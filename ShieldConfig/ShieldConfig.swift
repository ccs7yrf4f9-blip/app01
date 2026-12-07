import ManagedSettings
import ManagedSettingsUI
import UIKit

/// 잠긴 앱을 열면 뜨는 화면 → 내 펫이 나와요
final class ShieldConfig: ShieldConfigurationDataSource {
    override func configuration(shielding application: Application) -> ShieldConfiguration { make() }

    override func configuration(shielding application: Application, in category: ActivityCategory) -> ShieldConfiguration { make() }

    override func configuration(shielding webDomain: WebDomain) -> ShieldConfiguration { make() }

    override func configuration(shielding webDomain: WebDomain, in category: ActivityCategory) -> ShieldConfiguration { make() }

    private func make() -> ShieldConfiguration {
        let ko = L10n.lang == "ko"
        let name = Shared.name
        let focusing = Growth.isFocusing
        let title: String
        let subtitle: String
        if focusing {
            title = ko ? "\(name) 자는 중 💤" : "\(name) is sleeping 💤"
            subtitle = ko ? "집중이 끝나면 깨워 줄게요. 조금만 참으면 XP를 받아요!" : "Hang in there — finish your focus to earn XP!"
        } else {
            title = ko ? "\(name)(이)가 쉬자고 해요 🐾" : "\(name) wants a break 🐾"
            subtitle = ko ? "오늘 목표 시간을 다 썼어요. 내일 같이 놀아요!" : "You've hit today's goal. Let's play tomorrow!"
        }
        // 앱이 찍어 둔 펫 사진 (메모리가 작아서 작게 줄여요)
        var icon: UIImage?
        if let url = Shared.snapshotURL, let img = UIImage(contentsOfFile: url.path) {
            icon = img.preparingThumbnail(of: CGSize(width: 160, height: 160)) ?? img
        }
        let brown = UIColor(red: 0.36, green: 0.22, blue: 0.13, alpha: 1)
        return ShieldConfiguration(
            backgroundBlurStyle: .systemThinMaterialLight,
            backgroundColor: UIColor(red: 1.0, green: 0.95, blue: 0.88, alpha: 0.9),
            icon: icon,
            title: .init(text: title, color: brown),
            subtitle: .init(text: subtitle, color: brown.withAlphaComponent(0.8)),
            primaryButtonLabel: .init(text: ko ? "알겠어요" : "OK", color: .white),
            primaryButtonBackgroundColor: UIColor(red: 0.91, green: 0.54, blue: 0.18, alpha: 1),
            secondaryButtonLabel: nil
        )
    }
}
