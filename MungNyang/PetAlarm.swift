import Foundation
import UserNotifications
#if canImport(AlarmKit)
import AlarmKit
import SwiftUI
#endif

#if canImport(AlarmKit)
@available(iOS 26.0, *)
struct PetAlarmMeta: AlarmMetadata {}
#endif

/// 펫 알람
/// - iOS 26 이상: AlarmKit → 무음 모드에서도 울리고 잠금 화면에 알람 화면이 떠요 (기본 시계 알람처럼)
/// - 그 아래: 일반 알림 (소리 짧게)
/// 알람 시각부터 30분 안에 앱을 열면 '제때 일어났다' +5 XP (Growth.checkWake)
enum PetAlarm {
    private static let notifID = "mn.petAlarm"

    /// 알람을 켜면 AlarmKit 이 실제로 쓰였는지 알려 줘요
    enum Kind { case off, alarmKit, notification, denied }

    /// 저장된 설정(Growth.alarmOn · alarmTime)대로 다시 예약
    @discardableResult
    static func apply() async -> Kind {
        await cancelAll()
        guard Growth.alarmOn else { return .off }
        let mins = Shared.minutes(Growth.alarmTime)
        let h = mins / 60, m = mins % 60
        #if canImport(AlarmKit)
        if #available(iOS 26.0, *) {
            if await scheduleAlarmKit(hour: h, minute: m) { return .alarmKit }
        }
        #endif
        return await scheduleNotification(hour: h, minute: m) ? .notification : .denied
    }

    private static var title: String {
        L10n.lang == "ko" ? "\(Shared.emoji) \(Shared.name)(이)가 깨우고 있어요!" : "\(Shared.emoji) \(Shared.name) is waking you up!"
    }

    // MARK: AlarmKit (iOS 26+)

    #if canImport(AlarmKit)
    @available(iOS 26.0, *)
    private static func scheduleAlarmKit(hour: Int, minute: Int) async -> Bool {
        let manager = AlarmManager.shared
        do {
            if manager.authorizationState != .authorized {
                guard try await manager.requestAuthorization() == .authorized else { return false }
            }
            let ko = L10n.lang == "ko"
            let stop = AlarmButton(text: LocalizedStringResource(stringLiteral: ko ? "일어났어!" : "I'm up!"),
                                   textColor: .white,
                                   systemImageName: "sun.max.fill")
            let alert = AlarmPresentation.Alert(title: LocalizedStringResource(stringLiteral: title),
                                                stopButton: stop)
            let attributes = AlarmAttributes<PetAlarmMeta>(presentation: AlarmPresentation(alert: alert),
                                                           metadata: PetAlarmMeta(),
                                                           tintColor: .orange)
            let everyDay: [Locale.Weekday] = [.sunday, .monday, .tuesday, .wednesday, .thursday, .friday, .saturday]
            let schedule = Alarm.Schedule.relative(.init(time: .init(hour: hour, minute: minute),
                                                         repeats: .weekly(everyDay)))
            let id = UUID()
            _ = try await manager.schedule(id: id, configuration: .alarm(schedule: schedule, attributes: attributes))
            Shared.defaults.set(id.uuidString, forKey: "a.kitID")
            return true
        } catch {
            print("AlarmKit:", error)
            return false
        }
    }
    #endif

    // MARK: 일반 알림 (iOS 17~25)

    private static func scheduleNotification(hour: Int, minute: Int) async -> Bool {
        let center = UNUserNotificationCenter.current()
        let ok = (try? await center.requestAuthorization(options: [.alert, .sound])) ?? false
        guard ok else { return false }
        let content = UNMutableNotificationContent()
        content.title = title
        content.body = L10n.lang == "ko" ? "30분 안에 앱을 열면 보너스 XP를 받아요 ☀️" : "Open the app within 30 min for bonus XP ☀️"
        content.sound = .default
        let trigger = UNCalendarNotificationTrigger(dateMatching: DateComponents(hour: hour, minute: minute), repeats: true)
        do {
            try await center.add(UNNotificationRequest(identifier: notifID, content: content, trigger: trigger))
            return true
        } catch { return false }
    }

    static func cancelAll() async {
        UNUserNotificationCenter.current().removePendingNotificationRequests(withIdentifiers: [notifID])
        #if canImport(AlarmKit)
        if #available(iOS 26.0, *) {
            let manager = AlarmManager.shared
            for alarm in (try? manager.alarms) ?? [] { try? manager.cancel(id: alarm.id) }
            Shared.defaults.removeObject(forKey: "a.kitID")
        }
        #endif
    }
}
