import Foundation

/// 펫 성장 · 스크린 타임 기록
/// 앱 · 위젯 · 스크린 타임 확장(모니터 · 차단 화면)이 App Group 저장소를 같이 써요.
///
/// 규칙
/// - 하루 사용 시간은 30분 단위 '이상' 값으로만 알 수 있어요 (애플이 정확한 숫자를 안 줘요).
/// - 다음 날 앱을 열면 지난 날들을 정산해요: 목표보다 덜 썼으면 XP + 연속 기록, 넘었으면 조금만.
/// - 집중 모드를 끝까지 지키면 보너스, 펫 알람에 제때 일어나면 보너스.
enum Growth {
    private static var d: UserDefaults { Shared.defaults }

    // MARK: 성장 단계 (외형: 크기가 달라져요)

    struct Stage {
        let index: Int
        let need: Int        // 필요한 누적 XP
        let ko: String
        let en: String
        let emoji: String
        let size: Double     // 펫 크기 배율
        var label: String { L10n.lang == "ko" ? ko : en }
    }

    static let stages: [Stage] = [
        Stage(index: 0, need: 0,   ko: "아기",   en: "Baby",   emoji: "🍼", size: 0.72),
        Stage(index: 1, need: 60,  ko: "어린이", en: "Kid",    emoji: "🌱", size: 0.84),
        Stage(index: 2, need: 180, ko: "청소년", en: "Teen",   emoji: "🌿", size: 0.95),
        Stage(index: 3, need: 400, ko: "어른",   en: "Adult",  emoji: "🌳", size: 1.05),
        Stage(index: 4, need: 800, ko: "전설",   en: "Legend", emoji: "👑", size: 1.15),
    ]

    static var xp: Int {
        get { d.integer(forKey: "g.xp") }
        set { d.set(max(0, newValue), forKey: "g.xp") }
    }

    static var streak: Int {
        get { d.integer(forKey: "g.streak") }
        set { d.set(newValue, forKey: "g.streak") }
    }

    static func stage(for xp: Int) -> Stage { stages.last { xp >= $0.need } ?? stages[0] }
    static var stage: Stage { stage(for: xp) }
    static var nextStage: Stage? { stages.first { $0.need > xp } }

    /// 다음 단계까지 진행률 (0~1, 마지막 단계면 1)
    static var progress: Double {
        guard let next = nextStage else { return 1 }
        let cur = stage.need
        return Double(xp - cur) / Double(max(1, next.need - cur))
    }

    /// XP 추가. 단계가 올랐으면 true
    @discardableResult
    static func add(_ n: Int) -> Bool {
        let before = stage.index
        xp += n
        return stage.index > before
    }

    // MARK: 목표 · 잠금

    /// 하루 목표 사용 시간(분). 기본 3시간
    static var goalMinutes: Int {
        get { let v = d.integer(forKey: "g.goal"); return v > 0 ? v : 180 }
        set { d.set(newValue, forKey: "g.goal") }
    }

    /// 목표를 넘으면 고른 앱을 잠글지
    static var limitOn: Bool {
        get { d.bool(forKey: "g.limit") }
        set { d.set(newValue, forKey: "g.limit") }
    }

    /// 그날의 목표 (목표를 바꿔도 이미 시작한 날에는 적용 안 돼요 → 정산 꼼수 방지)
    static func goal(for day: String) -> Int {
        (d.dictionary(forKey: "g.goals") as? [String: Int])?[day] ?? goalMinutes
    }

    // MARK: 날짜별 사용량

    static func dayKey(_ date: Date = Date()) -> String {
        let c = Calendar.current.dateComponents([.year, .month, .day], from: date)
        return String(format: "%04d-%02d-%02d", c.year ?? 0, c.month ?? 0, c.day ?? 0)
    }

    /// [날짜: 분] — 30분 단위 '이상' 값
    static var usage: [String: Int] {
        get { (d.dictionary(forKey: "g.usage") as? [String: Int]) ?? [:] }
        set { d.set(newValue, forKey: "g.usage") }
    }

    /// 측정을 시작한 날로 표시 (아직 30분 안 썼으면 0)
    static func markTracked(_ day: String = dayKey()) {
        var u = usage
        if u[day] == nil { u[day] = 0; usage = prune(u) }
        var g = (d.dictionary(forKey: "g.goals") as? [String: Int]) ?? [:]
        if g[day] == nil { g[day] = goalMinutes; d.set(prune(g), forKey: "g.goals") }
    }

    /// 스크린 타임 모니터가 'n분 도달'을 알려줄 때
    static func record(minutes: Int, day: String = dayKey()) {
        markTracked(day)
        var u = usage
        u[day] = max(u[day] ?? 0, minutes)
        usage = u
    }

    static var todayMinutes: Int? { usage[dayKey()] }

    /// 오래된 기록은 40일만 남겨요
    private static func prune(_ dict: [String: Int]) -> [String: Int] {
        guard dict.count > 40 else { return dict }
        let keep = Set(dict.keys.sorted().suffix(40))
        return dict.filter { keep.contains($0.key) }
    }

    // MARK: 정산 (앱을 열 때)

    struct Settlement {
        var days = 0        // 정산한 날 수
        var metGoal = 0     // 목표를 지킨 날 수
        var gained = 0      // 얻은 XP
    }

    @discardableResult
    static func settle(now: Date = Date()) -> Settlement {
        let today = dayKey(now)
        let last = d.string(forKey: "g.settled") ?? ""
        let u = usage
        let pending = u.keys.filter { $0 < today && $0 > last }.sorted()
        var r = Settlement()
        guard !pending.isEmpty else { return r }
        for day in pending {
            let used = u[day] ?? 0
            let dayGoal = goal(for: day)
            r.days += 1
            if used < dayGoal {                          // 30분 단위 '이상' 값이 목표보다 작으면 목표 달성
                streak += 1
                r.metGoal += 1
                let saved = dayGoal - used               // 아낀 시간 30분마다 +2 (최대 +10)
                r.gained += 10 + min(10, saved / 30 * 2) + min(10, streak)
            } else {
                streak = 0
                r.gained += 2                         // 그래도 참여 보상
            }
        }
        xp += r.gained
        d.set(pending.last, forKey: "g.settled")
        return r
    }

    // MARK: 집중 모드

    static var focusEnd: Date? {
        get { let t = d.double(forKey: "f.end"); return t > 0 ? Date(timeIntervalSince1970: t) : nil }
        set { d.set(newValue?.timeIntervalSince1970 ?? 0, forKey: "f.end") }
    }

    static var focusMinutes: Int {
        get { d.integer(forKey: "f.min") }
        set { d.set(newValue, forKey: "f.min") }
    }

    static var isFocusing: Bool { (focusEnd ?? .distantPast) > Date() }

    static func focusReward(minutes: Int) -> Int { 3 + minutes / 10 }

    // MARK: 펫 알람

    static var alarmOn: Bool {
        get { d.bool(forKey: "a.on") }
        set { d.set(newValue, forKey: "a.on") }
    }

    /// "07:00"
    static var alarmTime: String {
        get { d.string(forKey: "a.time") ?? "07:00" }
        set { d.set(newValue, forKey: "a.time") }
    }

    /// 알람 시각부터 30분 안에 앱을 열면 '제때 일어났다' 보너스 (하루 한 번)
    static func checkWake(now: Date = Date()) -> Bool {
        guard alarmOn else { return false }
        let today = dayKey(now)
        guard d.string(forKey: "a.wakeDay") != today else { return false }
        let c = Calendar.current.dateComponents([.hour, .minute], from: now)
        let nowMin = (c.hour ?? 0) * 60 + (c.minute ?? 0)
        let start = Shared.minutes(alarmTime)
        guard nowMin >= start && nowMin < start + 30 else { return false }
        d.set(today, forKey: "a.wakeDay")
        add(5)
        return true
    }
}
