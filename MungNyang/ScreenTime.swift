import Foundation
import FamilyControls
import DeviceActivity
import ManagedSettings

/// 앱 쪽 스크린 타임: 권한 · 고른 앱 저장 · 매일 측정 시작 · 집중 모드
@MainActor
final class ScreenTime: ObservableObject {
    static let shared = ScreenTime()

    @Published private(set) var authorized = AuthorizationCenter.shared.authorizationStatus == .approved
    @Published private(set) var selection = ScreenTimeShared.selection

    private let center = DeviceActivityCenter()

    var hasSelection: Bool { !ScreenTimeShared.isEmpty(selection) }

    /// "앱 3 · 카테고리 2"
    var selectionSummary: String {
        let ko = L10n.lang == "ko"
        guard hasSelection else { return ko ? "고르기" : "Choose" }
        var parts: [String] = []
        if !selection.categoryTokens.isEmpty { parts.append((ko ? "카테고리 " : "Categories ") + "\(selection.categoryTokens.count)") }
        if !selection.applicationTokens.isEmpty { parts.append((ko ? "앱 " : "Apps ") + "\(selection.applicationTokens.count)") }
        if !selection.webDomainTokens.isEmpty { parts.append((ko ? "웹 " : "Web ") + "\(selection.webDomainTokens.count)") }
        return parts.joined(separator: " · ")
    }

    func refresh() {
        authorized = AuthorizationCenter.shared.authorizationStatus == .approved
    }

    /// 스크린 타임 권한 (본인 기기 · Face ID 확인)
    func requestAuthorization() async {
        do { try await AuthorizationCenter.shared.requestAuthorization(for: .individual) } catch {}
        refresh()
        if authorized { startDaily() }
    }

    func save(_ s: FamilyActivitySelection) {
        selection = s
        ScreenTimeShared.selection = s
        startDaily()
        if !Growth.limitOn { ScreenTimeShared.unshield(.limit) }
    }

    /// 매일 0시~23시59분 측정 (30분마다 도달 이벤트 → 모니터 확장이 기록)
    func startDaily() {
        guard authorized, hasSelection else { return }
        Growth.markTracked()
        let schedule = DeviceActivitySchedule(intervalStart: DateComponents(hour: 0, minute: 0),
                                              intervalEnd: DateComponents(hour: 23, minute: 59),
                                              repeats: true)
        var events: [DeviceActivityEvent.Name: DeviceActivityEvent] = [:]
        for m in ScreenTimeShared.thresholds {
            events[ScreenTimeShared.eventName(m)] = event(minutes: m)
        }
        center.stopMonitoring([.daily])
        do { try center.startMonitoring(.daily, during: schedule, events: events) }
        catch { print("startMonitoring daily:", error) }
    }

    private func event(minutes m: Int) -> DeviceActivityEvent {
        let th = DateComponents(hour: m / 60, minute: m % 60)
        if #available(iOS 17.4, *) {
            // 하루 중간에 시작해도 오늘 이미 쓴 시간까지 세요
            return DeviceActivityEvent(applications: selection.applicationTokens,
                                       categories: selection.categoryTokens,
                                       webDomains: selection.webDomainTokens,
                                       threshold: th,
                                       includesPastActivity: true)
        }
        return DeviceActivityEvent(applications: selection.applicationTokens,
                                   categories: selection.categoryTokens,
                                   webDomains: selection.webDomainTokens,
                                   threshold: th)
    }

    /// 목표 초과 잠금 켜기/끄기
    func setLimit(_ on: Bool) {
        Growth.limitOn = on
        if on {
            // 이미 오늘 목표를 넘었으면 바로 잠가요
            if let used = Growth.todayMinutes, used >= Growth.goal(for: Growth.dayKey()) {
                ScreenTimeShared.shield(selection, in: .limit)
            }
        } else {
            ScreenTimeShared.unshield(.limit)
        }
    }

    // MARK: 집중 모드

    enum FocusError: Error { case notReady }

    /// 고른 앱을 잠그고, 끝나는 시각에 모니터 확장이 풀어요. (애플 규칙: 최소 15분)
    func startFocus(minutes: Int) throws {
        guard authorized, hasSelection else { throw FocusError.notReady }
        let now = Date()
        let end = now.addingTimeInterval(Double(max(15, minutes)) * 60)
        let cal = Calendar.current
        let comps: Set<Calendar.Component> = [.year, .month, .day, .hour, .minute, .second]
        let schedule = DeviceActivitySchedule(intervalStart: cal.dateComponents(comps, from: now),
                                              intervalEnd: cal.dateComponents(comps, from: end),
                                              repeats: false)
        center.stopMonitoring([.focus])
        try center.startMonitoring(.focus, during: schedule)
        ScreenTimeShared.shield(selection, in: .focus)
        Growth.focusEnd = end
        Growth.focusMinutes = minutes
        FocusLive.start(end: end)
    }

    /// 중간에 그만두기 (보상 없음)
    func cancelFocus() {
        center.stopMonitoring([.focus])
        ScreenTimeShared.unshield(.focus)
        Growth.focusEnd = nil
        Growth.focusMinutes = 0
        FocusLive.endAll(done: false)
    }

    /// 집중이 끝났으면 정리하고 보상 XP 를 돌려줘요
    func finishFocusIfDone(now: Date = Date()) -> Int? {
        guard let end = Growth.focusEnd, now >= end else { return nil }
        let minutes = Growth.focusMinutes
        ScreenTimeShared.unshield(.focus)       // 모니터가 이미 풀었어도 한 번 더
        center.stopMonitoring([.focus])
        Growth.focusEnd = nil
        Growth.focusMinutes = 0
        FocusLive.endAll(done: true)
        let gain = Growth.focusReward(minutes: minutes)
        Growth.add(gain)
        return gain
    }
}
