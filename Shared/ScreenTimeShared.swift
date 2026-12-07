import Foundation
import FamilyControls
import DeviceActivity
import ManagedSettings

/// 앱과 스크린 타임 모니터 확장이 같이 쓰는 이름 · 저장
extension DeviceActivityName {
    /// 매일 0시~23시59분: 사용 시간을 30분 단위로 기록
    static let daily = Self("mn.daily")
    /// 집중 모드 한 번 (끝나면 잠금 해제)
    static let focus = Self("mn.focus")
}

extension ManagedSettingsStore.Name {
    /// 목표 시간을 넘었을 때 잠금
    static let limit = Self("mn.limit")
    /// 집중 모드 잠금
    static let focus = Self("mn.focus")
}

enum ScreenTimeShared {
    /// 30분 ~ 12시간, 30분마다 '도달' 이벤트
    static let thresholds = Array(stride(from: 30, through: 720, by: 30))

    static func eventName(_ minutes: Int) -> DeviceActivityEvent.Name { .init("u\(minutes)") }

    static func minutes(of event: DeviceActivityEvent.Name) -> Int? {
        let raw = event.rawValue
        guard raw.hasPrefix("u") else { return nil }
        return Int(raw.dropFirst())
    }

    /// 사용자가 고른 앱 · 카테고리 (FamilyActivitySelection 은 Codable)
    static var selection: FamilyActivitySelection {
        get {
            guard let data = Shared.defaults.data(forKey: "st.selection"),
                  let s = try? PropertyListDecoder().decode(FamilyActivitySelection.self, from: data) else {
                return FamilyActivitySelection()
            }
            return s
        }
        set {
            if let data = try? PropertyListEncoder().encode(newValue) {
                Shared.defaults.set(data, forKey: "st.selection")
            }
        }
    }

    static func isEmpty(_ s: FamilyActivitySelection) -> Bool {
        s.applicationTokens.isEmpty && s.categoryTokens.isEmpty && s.webDomainTokens.isEmpty
    }

    /// 고른 앱 · 카테고리 · 웹사이트를 잠가요 (펫 차단 화면이 떠요)
    static func shield(_ s: FamilyActivitySelection, in name: ManagedSettingsStore.Name) {
        let store = ManagedSettingsStore(named: name)
        store.shield.applications = s.applicationTokens.isEmpty ? nil : s.applicationTokens
        store.shield.applicationCategories = s.categoryTokens.isEmpty ? nil : .specific(s.categoryTokens)
        store.shield.webDomains = s.webDomainTokens.isEmpty ? nil : s.webDomainTokens
        store.shield.webDomainCategories = s.categoryTokens.isEmpty ? nil : .specific(s.categoryTokens)
    }

    static func unshield(_ name: ManagedSettingsStore.Name) {
        ManagedSettingsStore(named: name).clearAllSettings()
    }
}
