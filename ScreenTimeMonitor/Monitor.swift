import DeviceActivity
import ManagedSettings
import FamilyControls
import Foundation

/// 스크린 타임 모니터 (앱이 꺼져 있어도 시스템이 불러줘요)
/// - 매일 0시: 오늘 기록 시작 · 어제 잠금 풀기
/// - 30분 도달할 때마다: 사용 시간 기록, 목표를 넘었고 잠금이 켜져 있으면 고른 앱 잠그기
/// - 집중 모드가 끝나면: 잠금 풀기
final class Monitor: DeviceActivityMonitor {
    override func intervalDidStart(for activity: DeviceActivityName) {
        super.intervalDidStart(for: activity)
        if activity == .daily {
            Growth.markTracked()
            ScreenTimeShared.unshield(.limit)
        }
    }

    override func intervalDidEnd(for activity: DeviceActivityName) {
        super.intervalDidEnd(for: activity)
        if activity == .focus {
            ScreenTimeShared.unshield(.focus)
        }
    }

    override func eventDidReachThreshold(_ event: DeviceActivityEvent.Name, activity: DeviceActivityName) {
        super.eventDidReachThreshold(event, activity: activity)
        guard activity == .daily, let minutes = ScreenTimeShared.minutes(of: event) else { return }
        let day = Growth.dayKey()
        Growth.record(minutes: minutes, day: day)
        if Growth.limitOn && minutes >= Growth.goal(for: day) {
            ScreenTimeShared.shield(ScreenTimeShared.selection, in: .limit)
        }
    }
}
