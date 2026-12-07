import Foundation
import ActivityKit

/// 잠금 화면 · 다이내믹 아일랜드에 뜨는 '펫이 자는 중' 카드 (라이브 액티비티)
struct FocusAttributes: ActivityAttributes {
    struct ContentState: Codable, Hashable {
        var end: Date       // 집중 끝나는 시각
        var done: Bool      // 끝까지 지켰는지
    }
    var name: String
    var emoji: String
}
