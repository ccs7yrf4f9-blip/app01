import UIKit
import GoogleMobileAds
import AppTrackingTransparency

/// Google AdMob 배너 (설정 화면 맨 아래에만)
/// 전체연령 앱: 추적 허용(ATT)을 물어본 뒤 광고를 시작해요.
/// 허용하면 맞춤 광고, 거절해도 일반 광고는 나와요. 광고 내용은 전체이용가(G)만.
enum Ads {
    /// Info.plist 의 MNBannerUnitID (project.yml 의 ADMOB_BANNER_ID 값). 비어 있으면 구글 테스트 광고.
    static var bannerID: String {
        let v = Bundle.main.object(forInfoDictionaryKey: "MNBannerUnitID") as? String ?? ""
        return v.isEmpty ? "ca-app-pub-3940256099942544/2435281174" : v
    }

    private static var started = false

    static func configure() {
        guard !started else { return }
        let c = MobileAds.shared.requestConfiguration
        c.maxAdContentRating = .general      // 앱 등급 4+ 에 맞춰 전체이용가 광고만
        MobileAds.shared.start(completionHandler: nil)
        started = true
    }

    /// 추적 허용 팝업 → 끝나면 광고 시작. 앱이 화면에 떠 있을 때 불러야 팝업이 떠요.
    static func requestTrackingThenStart() {
        guard ATTrackingManager.trackingAuthorizationStatus == .notDetermined else { configure(); return }
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.8) {
            ATTrackingManager.requestTrackingAuthorization { _ in
                DispatchQueue.main.async { configure() }
            }
        }
    }

    /// 배너를 붙이고 그 높이를 돌려줘요
    @discardableResult
    static func attachBanner(to container: UIView, root: UIViewController, width: CGFloat) -> CGFloat {
        if !started { configure() }
        let size = currentOrientationAnchoredAdaptiveBanner(width: width)
        let banner = BannerView(adSize: size)
        banner.adUnitID = bannerID
        banner.rootViewController = root
        banner.translatesAutoresizingMaskIntoConstraints = false
        container.addSubview(banner)
        NSLayoutConstraint.activate([
            banner.centerXAnchor.constraint(equalTo: container.centerXAnchor),
            banner.topAnchor.constraint(equalTo: container.topAnchor),
        ])
        banner.load(Request())
        return size.size.height
    }
}
