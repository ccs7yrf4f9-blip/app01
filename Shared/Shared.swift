import Foundation

/// 앱과 홈 화면 위젯이 함께 쓰는 저장소 (App Group)
enum Shared {
    static let group = "group.com.jaegeon.mungnyang"
    static var defaults: UserDefaults { UserDefaults(suiteName: group) ?? .standard }

    /// 설정 화면(setup.html)이 쓰는 상태 JSON: breed · name · size · lang · outfit · meals
    static var stateJSON: String {
        get { defaults.string(forKey: "state") ?? "{}" }
        set { defaults.set(newValue, forKey: "state") }
    }

    static var state: [String: Any] {
        guard let d = stateJSON.data(using: .utf8),
              let o = try? JSONSerialization.jsonObject(with: d) as? [String: Any] else { return [:] }
        return o
    }

    static func update(_ change: (inout [String: Any]) -> Void) {
        var s = state
        change(&s)
        if let d = try? JSONSerialization.data(withJSONObject: s), let j = String(data: d, encoding: .utf8) {
            stateJSON = j
        }
    }

    /// 설정 화면에서 받은 JSON 저장 (소리 설정은 펫 메뉴에서만 바꿔요)
    static func saveFromSetup(_ json: String) {
        guard let d = json.data(using: .utf8),
              let o = try? JSONSerialization.jsonObject(with: d) as? [String: Any] else { return }
        update { s in for (k, v) in o where k != "sound" { s[k] = v } }
    }

    static var sound: Bool {
        get { defaults.object(forKey: "sound") as? Bool ?? true }
        set { defaults.set(newValue, forKey: "sound") }
    }

    /// 처음 설정(동물 고르기)을 마쳤는지
    static var started: Bool {
        get { defaults.bool(forKey: "started") }
        set { defaults.set(newValue, forKey: "started") }
    }

    static var name: String {
        let n = (state["name"] as? String) ?? ""
        return n.isEmpty ? (L10n.lang == "ko" ? "몽이" : "Max") : n
    }

    static var breed: String { (state["breed"] as? String) ?? "pomeranian" }

    static var emoji: String {
        switch breed {
        case "scottish", "ragdoll", "bengal", "mainecoon", "siamese": return "🐱"
        case "whitebunny", "lop", "dutch", "lionhead": return "🐰"
        default: return "🐶"
        }
    }

    static var meals: [String] { (state["meals"] as? [String]) ?? ["08:00", "12:30", "19:00"] }

    /// 위젯에 보여 줄 펫 사진 (앱이 화면에서 찍어 둔 것)
    static var snapshotURL: URL? {
        FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: group)?
            .appendingPathComponent("pet.png")
    }

    // MARK: 밥 시간 (설정한 시각부터 20분)

    static func minutes(_ t: String) -> Int {
        let p = t.split(separator: ":").map { Int($0.trimmingCharacters(in: .whitespaces)) ?? 0 }
        return (p.first ?? 0) * 60 + (p.count > 1 ? p[1] : 0)
    }

    /// 지금이 밥 시간이면 (몇 번째 끼니, 시각)
    static func currentMeal(at date: Date = Date()) -> (index: Int, time: String)? {
        let c = Calendar.current.dateComponents([.hour, .minute], from: date)
        let now = (c.hour ?? 0) * 60 + (c.minute ?? 0)
        for (i, t) in meals.enumerated() {
            let s = minutes(t)
            if now >= s && now < s + 20 { return (i, t) }
        }
        return nil
    }

    /// 다음 밥 시각 (예: "12:30")
    static func nextMeal(after date: Date = Date()) -> String? {
        let c = Calendar.current.dateComponents([.hour, .minute], from: date)
        let now = (c.hour ?? 0) * 60 + (c.minute ?? 0)
        let sorted = meals.sorted { minutes($0) < minutes($1) }
        return sorted.first { minutes($0) > now } ?? sorted.first
    }
}
