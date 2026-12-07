import Foundation
import ActivityKit

/// 집중 모드 동안 잠금 화면 · 꺼진 화면(AOD) · 다이내믹 아일랜드에 '펫이 자는 중' 카드
enum FocusLive {
    static func start(end: Date) {
        guard ActivityAuthorizationInfo().areActivitiesEnabled else { return }
        endAll(done: false)
        let attrs = FocusAttributes(name: Shared.name, emoji: Shared.emoji)
        let content = ActivityContent(state: FocusAttributes.ContentState(end: end, done: false),
                                      staleDate: end)
        do { _ = try Activity.request(attributes: attrs, content: content, pushType: nil) }
        catch { print("Live Activity:", error) }
    }

    /// done: 끝까지 지켰으면 '다 잤어요!'를 10분 보여 주고 사라져요
    static func endAll(done: Bool) {
        for activity in Activity<FocusAttributes>.activities {
            let state = FocusAttributes.ContentState(end: activity.content.state.end, done: done)
            Task {
                await activity.end(ActivityContent(state: state, staleDate: nil),
                                   dismissalPolicy: done ? .after(Date().addingTimeInterval(600)) : .immediate)
            }
        }
    }
}
