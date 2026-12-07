import WidgetKit
import SwiftUI

/// 홈 화면 · 잠금 화면 위젯: 내 펫 모습 · 이름 · 밥 시간
/// (위젯을 누르면 앱이 열리고 펫과 놀 수 있어요)
struct PetEntry: TimelineEntry {
    let date: Date
    let name: String
    let emoji: String
    let image: UIImage?
    let line: String       // 밥 시간이면 "🍚 점심 시간이에요!", 아니면 "🍚 12:30"
    let hint: String
    let growth: String     // "🌱 어린이 · 🔥3"
}

struct PetProvider: TimelineProvider {
    func placeholder(in context: Context) -> PetEntry {
        PetEntry(date: Date(), name: "몽이", emoji: "🐶", image: nil, line: "🍚 12:30", hint: L10n.t("hint"), growth: "🌱 · 🔥3")
    }

    func getSnapshot(in context: Context, completion: @escaping (PetEntry) -> Void) {
        completion(entry(at: Date()))
    }

    /// 밥 시간이 시작하고 끝나는 때마다 위젯 글자가 바뀌도록 미리 만들어 둬요
    func getTimeline(in context: Context, completion: @escaping (Timeline<PetEntry>) -> Void) {
        let now = Date()
        var dates: [Date] = [now]
        let cal = Calendar.current
        for t in Shared.meals {
            let m = Shared.minutes(t)
            for dayOffset in 0...1 {
                guard let day = cal.date(byAdding: .day, value: dayOffset, to: cal.startOfDay(for: now)) else { continue }
                for d in [day.addingTimeInterval(Double(m * 60)), day.addingTimeInterval(Double((m + 20) * 60))]
                where d > now && d < now.addingTimeInterval(24 * 3600) {
                    dates.append(d)
                }
            }
        }
        let entries = dates.sorted().map { entry(at: $0) }
        completion(Timeline(entries: entries, policy: .after(now.addingTimeInterval(6 * 3600))))
    }

    private func entry(at date: Date) -> PetEntry {
        let name = Shared.name
        var img: UIImage?
        if let url = Shared.snapshotURL, let ui = UIImage(contentsOfFile: url.path) {
            img = ui.preparingThumbnail(of: CGSize(width: 300, height: 300)) ?? ui
        }
        let line: String
        if let m = Shared.currentMeal(at: date) {
            line = L10n.t("mealTitle", ["meal": L10n.mealName(m.index)])
        } else {
            line = "🍚 " + (Shared.nextMeal(after: date) ?? "--:--")
        }
        let st = Growth.stage
        let growth = "\(st.emoji) \(st.label) · 🔥\(Growth.streak)" + (Growth.isFocusing ? " · 💤" : "")
        return PetEntry(date: date, name: name, emoji: Shared.emoji, image: img, line: line, hint: L10n.t("hint"), growth: growth)
    }
}

struct PetWidgetView: View {
    @Environment(\.widgetFamily) var family
    let entry: PetEntry

    private let brown = Color(red: 0.36, green: 0.22, blue: 0.13)

    var petImage: some View {
        Group {
            if let img = entry.image {
                Image(uiImage: img).resizable().scaledToFit()
            } else {
                Text(entry.emoji).font(.system(size: 56))
            }
        }
    }

    var body: some View {
        switch family {
        case .accessoryCircular:
            ZStack {
                AccessoryWidgetBackground()
                Text(entry.emoji).font(.system(size: 26))
            }
        case .accessoryRectangular:
            VStack(alignment: .leading, spacing: 2) {
                Text("\(entry.emoji) \(entry.name)").font(.headline)
                Text(entry.line).font(.caption)
                Text(entry.growth).font(.caption2)
            }
        case .systemMedium:
            HStack(spacing: 12) {
                petImage.frame(width: 120, height: 120)
                VStack(alignment: .leading, spacing: 6) {
                    Text("\(entry.emoji) \(entry.name)").font(.headline).foregroundStyle(brown)
                    Text(entry.line).font(.subheadline.weight(.semibold)).foregroundStyle(.orange)
                    Text(entry.growth).font(.caption.weight(.semibold)).foregroundStyle(brown.opacity(0.8))
                    Text(entry.hint).font(.caption2).foregroundStyle(brown.opacity(0.6)).lineLimit(2)
                }
                Spacer(minLength: 0)
            }
        default:
            VStack(spacing: 2) {
                petImage.frame(maxWidth: .infinity, maxHeight: .infinity)
                Text(entry.name).font(.caption.weight(.bold)).foregroundStyle(brown).lineLimit(1)
                Text(entry.line).font(.caption2.weight(.semibold)).foregroundStyle(.orange).lineLimit(1)
            }
        }
    }
}

struct PetWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "PetWidget", provider: PetProvider()) { entry in
            PetWidgetView(entry: entry)
                .containerBackground(for: .widget) {
                    LinearGradient(colors: [Color(red: 1.0, green: 0.95, blue: 0.88),
                                            Color(red: 1.0, green: 0.90, blue: 0.80)],
                                   startPoint: .top, endPoint: .bottom)
                }
        }
        .configurationDisplayName("멍냥친구")
        .description(L10n.t("hint"))
        .supportedFamilies([.systemSmall, .systemMedium, .accessoryCircular, .accessoryRectangular])
    }
}

@main
struct PetWidgetBundle: WidgetBundle {
    var body: some Widget {
        PetWidget()
        FocusLiveActivity()
    }
}
