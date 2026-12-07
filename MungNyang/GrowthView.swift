import SwiftUI
import FamilyControls

/// 🌱 성장 화면: 펫 성장 · 스크린 타임 목표 · 집중 모드 · 펫 알람
struct GrowthView: View {
    var onClose: () -> Void

    @ObservedObject private var st = ScreenTime.shared
    @State private var showPicker = false
    @State private var pickSel = ScreenTimeShared.selection
    @State private var goal = Double(Growth.goalMinutes)
    @State private var limitOn = Growth.limitOn
    @State private var focusMin = 30
    @State private var alarmOn = Growth.alarmOn
    @State private var alarmDate = GrowthView.date(from: Growth.alarmTime)
    @State private var note: String?
    @State private var now = Date()

    private let tick = Timer.publish(every: 1, on: .main, in: .common).autoconnect()
    private let ko = L10n.lang == "ko"
    private let orange = Color(red: 0.91, green: 0.54, blue: 0.18)
    private let brown = Color(red: 0.36, green: 0.22, blue: 0.13)

    private func tr(_ k: String, _ e: String) -> String { ko ? k : e }

    var body: some View {
        NavigationStack {
            Form {
                growthSection
                screenTimeSection
                focusSection
                alarmSection
                if let note {
                    Section { Text(note).font(.callout).foregroundStyle(brown) }
                }
            }
            .navigationTitle(tr("🌱 성장", "🌱 Growth"))
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .confirmationAction) {
                    Button(tr("닫기", "Done")) { onClose() }
                }
            }
        }
        .tint(orange)
        .familyActivityPicker(isPresented: $showPicker, selection: $pickSel)
        .onChange(of: pickSel) { _, s in st.save(s) }
        .onReceive(tick) { t in
            now = t
            if let gain = st.finishFocusIfDone(now: t) {
                note = tr("집중 완료! +\(gain) XP 🎉", "Focus done! +\(gain) XP 🎉")
            }
        }
        .onAppear { st.refresh() }
    }

    // MARK: 성장

    private var growthSection: some View {
        let stage = Growth.stage
        return Section {
            HStack(spacing: 14) {
                Text(Shared.emoji).font(.system(size: 52))
                VStack(alignment: .leading, spacing: 6) {
                    Text("\(Shared.name) · \(stage.emoji) \(stage.label)")
                        .font(.headline).foregroundStyle(brown)
                    ProgressView(value: Growth.progress).tint(orange)
                    HStack {
                        if let next = Growth.nextStage {
                            Text("XP \(Growth.xp) / \(next.need) → \(next.emoji) \(next.label)")
                        } else {
                            Text("XP \(Growth.xp) · " + tr("최고 단계!", "Max stage!"))
                        }
                        Spacer()
                        Text("🔥 \(Growth.streak)" + tr("일", "d"))
                    }
                    .font(.caption).foregroundStyle(.secondary)
                }
            }
            .padding(.vertical, 4)
        } footer: {
            Text(tr("하루 목표보다 폰을 덜 쓰면 다음 날 XP를 받아요. 연속으로 지킬수록 더 많이 받아요.",
                    "Use your phone less than your daily goal to earn XP the next day. Streaks give more."))
        }
    }

    // MARK: 스크린 타임

    private var screenTimeSection: some View {
        Section {
            if !st.authorized {
                Button {
                    Task { await st.requestAuthorization() }
                } label: {
                    Label(tr("스크린 타임 연결하기", "Connect Screen Time"), systemImage: "hourglass")
                }
            } else {
                Button {
                    pickSel = st.selection
                    showPicker = true
                } label: {
                    LabeledContent(tr("측정할 앱", "Apps to count"), value: st.selectionSummary)
                }
                Stepper(value: $goal, in: 60...480, step: 30) {
                    LabeledContent(tr("하루 목표", "Daily goal"), value: Self.hm(Int(goal), ko: ko))
                }
                .onChange(of: goal) { _, v in Growth.goalMinutes = Int(v) }
                LabeledContent(tr("오늘 사용", "Used today"), value: todayText)
                Toggle(tr("목표를 넘으면 앱 잠그기", "Lock apps over goal"), isOn: $limitOn)
                    .onChange(of: limitOn) { _, v in st.setLimit(v) }
            }
        } header: {
            Text(tr("스크린 타임", "Screen Time"))
        } footer: {
            Text(st.authorized
                 ? tr("전체 사용 시간을 재려면 '측정할 앱'에서 모든 카테고리를 골라 주세요. 사용 시간은 30분 단위로 기록돼요. 목표를 바꾸면 내일부터 적용돼요.",
                      "To count total usage, select all categories. Usage is recorded in 30-minute steps. Goal changes apply from tomorrow.")
                 : tr("사용 시간 숫자는 이 폰 밖으로 나가지 않아요.", "Your usage never leaves this phone."))
        }
    }

    private var todayText: String {
        guard let m = Growth.todayMinutes else { return "—" }
        if m == 0 { return tr("30분 미만", "< 30 min") }
        return Self.hm(m, ko: ko) + tr(" 이상", "+")
    }

    // MARK: 집중 모드

    private var focusSection: some View {
        Section {
            if let end = Growth.focusEnd, end > now {
                HStack {
                    Text("💤 " + tr("\(Shared.name) 자는 중", "\(Shared.name) is sleeping"))
                    Spacer()
                    Text(timerInterval: now...end, countsDown: true)
                        .monospacedDigit().foregroundStyle(orange)
                }
                Button(tr("그만두기 (보상 없음)", "Give up (no reward)"), role: .destructive) {
                    st.cancelFocus()
                    note = tr("다음엔 끝까지 해 봐요 🐾", "Try to finish next time 🐾")
                }
            } else {
                Picker(tr("시간", "Length"), selection: $focusMin) {
                    ForEach([15, 30, 60, 90, 120], id: \.self) { Text(Self.hm($0, ko: ko)).tag($0) }
                }
                .pickerStyle(.segmented)
                Button {
                    do {
                        try st.startFocus(minutes: focusMin)
                        note = tr("집중 시작! 잠금 화면에서 \(Shared.name)(이)가 자는 걸 볼 수 있어요.",
                                  "Focus started! See \(Shared.name) sleeping on your Lock Screen.")
                    } catch {
                        note = tr("먼저 스크린 타임을 연결하고 '측정할 앱'을 골라 주세요.",
                                  "Connect Screen Time and choose apps first.")
                    }
                } label: {
                    Label(tr("집중 시작 (+\(Growth.focusReward(minutes: focusMin)) XP)", "Start focus (+\(Growth.focusReward(minutes: focusMin)) XP)"),
                          systemImage: "moon.zzz.fill")
                }
                .disabled(!st.authorized || !st.hasSelection)
            }
        } header: {
            Text(tr("집중 모드", "Focus mode"))
        } footer: {
            Text(tr("고른 앱이 잠기고, 끝까지 지키면 XP를 받아요.", "Chosen apps are locked. Finish to earn XP."))
        }
    }

    // MARK: 펫 알람

    private var alarmSection: some View {
        Section {
            Toggle(tr("펫이 깨워 주기", "Pet wake-up alarm"), isOn: $alarmOn)
                .onChange(of: alarmOn) { _, v in Growth.alarmOn = v; reschedule() }
            if alarmOn {
                DatePicker(tr("시각", "Time"), selection: $alarmDate, displayedComponents: .hourAndMinute)
                    .onChange(of: alarmDate) { _, v in Growth.alarmTime = Self.hhmm(v); reschedule() }
            }
        } header: {
            Text(tr("펫 알람", "Pet alarm"))
        } footer: {
            Text(tr("알람 후 30분 안에 앱을 열면 +5 XP. iOS 26 이상에서는 무음 모드에서도 울려요.",
                    "Open the app within 30 min of the alarm for +5 XP. On iOS 26+, it rings even in silent mode."))
        }
    }

    private func reschedule() {
        Task {
            let kind = await PetAlarm.apply()
            switch kind {
            case .denied:
                note = tr("알람 권한이 꺼져 있어요. 설정 앱에서 켜 주세요.", "Alarm permission is off. Turn it on in Settings.")
            case .notification:
                note = tr("이 iOS 버전에서는 일반 알림으로 깨워요.", "On this iOS version, a notification will wake you.")
            default:
                break
            }
        }
    }

    // MARK: 도우미

    static func hm(_ m: Int, ko: Bool) -> String {
        let h = m / 60, mm = m % 60
        if ko { return h == 0 ? "\(mm)분" : (mm == 0 ? "\(h)시간" : "\(h)시간 \(mm)분") }
        return h == 0 ? "\(mm)m" : (mm == 0 ? "\(h)h" : "\(h)h \(mm)m")
    }

    static func date(from hhmm: String) -> Date {
        let m = Shared.minutes(hhmm)
        return Calendar.current.date(bySettingHour: m / 60, minute: m % 60, second: 0, of: Date()) ?? Date()
    }

    static func hhmm(_ d: Date) -> String {
        let c = Calendar.current.dateComponents([.hour, .minute], from: d)
        return String(format: "%02d:%02d", c.hour ?? 7, c.minute ?? 0)
    }
}
