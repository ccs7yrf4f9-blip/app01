import ActivityKit
import WidgetKit
import SwiftUI

/// 집중 모드 라이브 액티비티: 잠금 화면 · 꺼진 화면(AOD) · 다이내믹 아일랜드
struct FocusLiveActivity: Widget {
    private static let brown = Color(red: 0.36, green: 0.22, blue: 0.13)
    private static let orange = Color(red: 0.91, green: 0.54, blue: 0.18)

    var body: some WidgetConfiguration {
        ActivityConfiguration(for: FocusAttributes.self) { ctx in
            FocusLockView(ctx: ctx)
                .activityBackgroundTint(Color(red: 1.0, green: 0.95, blue: 0.88))
                .activitySystemActionForegroundColor(Self.brown)
        } dynamicIsland: { ctx in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    Text(ctx.attributes.emoji).font(.system(size: 40))
                }
                DynamicIslandExpandedRegion(.trailing) {
                    FocusTimer(state: ctx.state, stale: ctx.isStale)
                        .font(.title2.weight(.bold)).foregroundStyle(Self.orange)
                }
                DynamicIslandExpandedRegion(.bottom) {
                    Text(FocusLockView.title(ctx))
                        .font(.subheadline.weight(.semibold))
                }
            } compactLeading: {
                Text("💤")
            } compactTrailing: {
                FocusTimer(state: ctx.state, stale: ctx.isStale)
                    .monospacedDigit().frame(maxWidth: 48).foregroundStyle(Self.orange)
            } minimal: {
                Text("💤")
            }
        }
    }
}

struct FocusLockView: View {
    let ctx: ActivityViewContext<FocusAttributes>

    static func done(_ ctx: ActivityViewContext<FocusAttributes>) -> Bool { ctx.state.done || ctx.isStale }

    static func title(_ ctx: ActivityViewContext<FocusAttributes>) -> String {
        let ko = L10n.lang == "ko"
        let n = ctx.attributes.name
        if done(ctx) { return ko ? "\(n) 다 잤어요! 앱에서 보상 받기 🎁" : "\(n) is awake! Open the app for your reward 🎁" }
        return ko ? "\(n) 자는 중… 폰은 잠시 내려놔요 💤" : "\(n) is sleeping… put your phone down 💤"
    }

    var body: some View {
        HStack(spacing: 14) {
            Text(Self.done(ctx) ? "☀️" : ctx.attributes.emoji).font(.system(size: 44))
            VStack(alignment: .leading, spacing: 4) {
                Text(Self.title(ctx))
                    .font(.headline)
                    .foregroundStyle(Color(red: 0.36, green: 0.22, blue: 0.13))
                    .lineLimit(2)
                FocusTimer(state: ctx.state, stale: ctx.isStale)
                    .font(.title2.weight(.bold).monospacedDigit())
                    .foregroundStyle(Color(red: 0.91, green: 0.54, blue: 0.18))
            }
            Spacer(minLength: 0)
        }
        .padding(16)
    }
}

/// 남은 시간 (시스템이 알아서 1초마다 줄여요 → 앱이 꺼져 있어도 정확)
struct FocusTimer: View {
    let state: FocusAttributes.ContentState
    let stale: Bool

    var body: some View {
        if state.done || stale || state.end <= Date() {
            Text("✓")
        } else {
            Text(timerInterval: Date()...state.end, countsDown: true)
        }
    }
}
