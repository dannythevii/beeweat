// BEEWEAT — widget dell'area riservata (Panoramica, api, cieli, segnalazioni, Assistenza).
// Target: solo «BeeweatWidgetExtension» (insieme a BeeweatWidgetShared.swift).
// Legge i dati con la chiave privata che l'app ha ricevuto dal server per l'admin collegato.
import WidgetKit
import SwiftUI

// MARK: - Dati

struct BWRow: Hashable {
    let title: String
    let sub: String
    let at: Date?
}

struct BWDay: Hashable {
    let day: String
    let cieli: Int
    let api: Int
}

struct BWData {
    var adminName = ""
    var api = 0, api7 = 0, cieli = 0, cieli24 = 0, segnalazioni = 0, sospese = 0, eventi30 = 0, admin = 0
    var giorni: [BWDay] = []
    var segnalazioniAperte: [BWRow] = []
    var nuoveApi: [BWRow] = []
    var assistenza: [BWRow] = []
    var ora: Date? = nil

    private static let isoFrac: ISO8601DateFormatter = { let f = ISO8601DateFormatter(); f.formatOptions = [.withInternetDateTime, .withFractionalSeconds]; return f }()
    private static let iso: ISO8601DateFormatter = { let f = ISO8601DateFormatter(); f.formatOptions = [.withInternetDateTime]; return f }()
    static func date(_ v: Any?) -> Date? {
        guard let s = v as? String else { return nil }
        return isoFrac.date(from: s) ?? iso.date(from: s)
    }
    private static func int(_ v: Any?) -> Int { (v as? NSNumber)?.intValue ?? Int(v as? String ?? "") ?? 0 }
    private static func str(_ v: Any?) -> String { (v as? String) ?? "" }

    init() {}
    init(_ o: [String: Any]) {
        adminName = Self.str(o["admin_name"])
        api = Self.int(o["api"]); api7 = Self.int(o["api_7g"])
        cieli = Self.int(o["cieli"]); cieli24 = Self.int(o["cieli_24h"])
        segnalazioni = Self.int(o["segnalazioni_aperte"]); sospese = Self.int(o["sospese"])
        eventi30 = Self.int(o["eventi_30g"]); admin = Self.int(o["admin"])
        giorni = ((o["giorni"] as? [[String: Any]]) ?? []).suffix(14).map { BWDay(day: Self.str($0["d"]), cieli: Self.int($0["cieli"]), api: Self.int($0["api"])) }
        segnalazioniAperte = ((o["segnalazioni"] as? [[String: Any]]) ?? []).map {
            BWRow(title: Self.str($0["reason"]), sub: "cielo di " + Self.str($0["who"]) + " · da " + Self.str($0["by"]), at: Self.date($0["at"]))
        }
        nuoveApi = ((o["nuove_api"] as? [[String: Any]]) ?? []).map {
            BWRow(title: Self.str($0["name"]), sub: Self.str($0["city"]), at: Self.date($0["at"]))
        }
        assistenza = ((o["assistenza"] as? [[String: Any]]) ?? []).map {
            BWRow(title: Self.str($0["name"]), sub: Self.str($0["text"]), at: Self.date($0["at"]))
        }
        ora = Self.date(o["ora"])
    }

    static var sample: BWData {
        var d = BWData()
        d.adminName = "Umberto"; d.api = 1204; d.api7 = 12; d.cieli = 3871; d.cieli24 = 23
        d.segnalazioni = 2; d.sospese = 1; d.eventi30 = 14; d.admin = 3
        d.giorni = [31, 28, 40, 22, 35, 19, 26, 44, 38, 29, 33, 27, 30, 23].enumerated().map { BWDay(day: "\($0.offset)", cieli: $0.element, api: $0.offset % 3) }
        d.segnalazioniAperte = [BWRow(title: "Foto non meteo", sub: "cielo di Ape · da Ape", at: Date().addingTimeInterval(-3600))]
        d.assistenza = [BWRow(title: "Ape", sub: "Ciao, non riesco a pubblicare il cielo", at: Date().addingTimeInterval(-1800))]
        return d
    }
}

enum BWLoad {
    case ok(BWData)
    case noKey
    case failed
}

enum BWClient {
    static func fetch() async -> BWLoad {
        guard let d = BWShared.defaults,
              let token = d.string(forKey: BWShared.kToken), !token.isEmpty,
              !d.bool(forKey: BWShared.kInvalid),
              let base = d.string(forKey: BWShared.kURL),
              let key = d.string(forKey: BWShared.kKey),
              let url = URL(string: base + "/rest/v1/rpc/bw_widget_admin") else { return .noKey }
        var req = URLRequest(url: url)
        req.httpMethod = "POST"
        req.timeoutInterval = 15
        req.setValue(key, forHTTPHeaderField: "apikey")
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        req.httpBody = try? JSONSerialization.data(withJSONObject: ["p_token": token])
        do {
            let (data, resp) = try await URLSession.shared.data(for: req)
            let code = (resp as? HTTPURLResponse)?.statusCode ?? 0
            let text = String(data: data, encoding: .utf8) ?? ""
            if code == 401 || code == 403 || text.contains("chiave del widget non valida") {
                d.set(true, forKey: BWShared.kInvalid)   // l'app ne chiederà una nuova alla prossima apertura
                d.removeObject(forKey: BWShared.kCache)
                return .noKey
            }
            guard code == 200, let obj = try JSONSerialization.jsonObject(with: data) as? [String: Any] else { return .failed }
            d.set(data, forKey: BWShared.kCache)
            return .ok(BWData(obj))
        } catch {
            return .failed
        }
    }

    static func cached() -> BWData? {
        guard let data = BWShared.defaults?.data(forKey: BWShared.kCache),
              let obj = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else { return nil }
        return BWData(obj)
    }
}

// MARK: - Timeline

struct BWEntry: TimelineEntry {
    enum State { case ok, stale, noKey }
    let date: Date
    let data: BWData?
    let state: State
}

struct BWProvider: TimelineProvider {
    func placeholder(in context: Context) -> BWEntry { BWEntry(date: Date(), data: .sample, state: .ok) }

    func getSnapshot(in context: Context, completion: @escaping (BWEntry) -> Void) {
        if context.isPreview { completion(placeholder(in: context)); return }
        Task { completion(await Self.entry()) }
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<BWEntry>) -> Void) {
        Task {
            let e = await Self.entry()
            let next = Calendar.current.date(byAdding: .minute, value: e.state == .ok ? 30 : 15, to: Date()) ?? Date().addingTimeInterval(1800)
            completion(Timeline(entries: [e], policy: .after(next)))
        }
    }

    static func entry() async -> BWEntry {
        switch await BWClient.fetch() {
        case .ok(let d): return BWEntry(date: Date(), data: d, state: .ok)
        case .noKey: return BWEntry(date: Date(), data: nil, state: .noKey)
        case .failed:
            if let c = BWClient.cached() { return BWEntry(date: Date(), data: c, state: .stale) }
            return BWEntry(date: Date(), data: nil, state: .noKey)
        }
    }
}

// MARK: - Aspetto

enum BW {
    static let navy = Color(red: 11 / 255, green: 20 / 255, blue: 48 / 255)        // #0B1430
    static let well = Color(red: 30 / 255, green: 43 / 255, blue: 92 / 255)        // #1E2B5C
    static let honey = Color(red: 245 / 255, green: 184 / 255, blue: 46 / 255)      // #F5B82E
    static let onHoney = Color(red: 42 / 255, green: 28 / 255, blue: 0)             // #2A1C00
    static let blue = Color(red: 143 / 255, green: 163 / 255, blue: 217 / 255)      // #8FA3D9
    static let soft = Color.white.opacity(0.7)
    static let dim = Color.white.opacity(0.55)

    static func n(_ v: Int) -> String {
        let f = NumberFormatter(); f.numberStyle = .decimal; f.locale = Locale(identifier: "it_IT")
        return f.string(from: NSNumber(value: v)) ?? "\(v)"
    }
}

/// La cella esagonale dell'alveare (punta in alto).
struct Hexagon: Shape {
    func path(in r: CGRect) -> Path {
        var p = Path()
        p.move(to: CGPoint(x: r.midX, y: r.minY))
        p.addLine(to: CGPoint(x: r.maxX, y: r.minY + r.height * 0.25))
        p.addLine(to: CGPoint(x: r.maxX, y: r.minY + r.height * 0.75))
        p.addLine(to: CGPoint(x: r.midX, y: r.maxY))
        p.addLine(to: CGPoint(x: r.minX, y: r.minY + r.height * 0.75))
        p.addLine(to: CGPoint(x: r.minX, y: r.minY + r.height * 0.25))
        p.closeSubpath()
        return p
    }
}

struct HexIcon: View {
    let size: CGFloat
    let symbol: String
    var hot = true
    var body: some View {
        ZStack {
            Hexagon().fill(hot ? BW.honey : BW.well)
            Image(systemName: symbol)
                .font(.system(size: size * 0.4, weight: .semibold))
                .foregroundColor(hot ? BW.onHoney : BW.soft)
        }
        .frame(width: size * 0.88, height: size)
    }
}

struct Kpi: View {
    let symbol: String
    let value: Int
    let label: String
    var hot = false
    var body: some View {
        HStack(spacing: 8) {
            HexIcon(size: 30, symbol: symbol, hot: hot)
            VStack(alignment: .leading, spacing: 1) {
                Text(BW.n(value)).font(.system(size: 15, weight: .semibold, design: .rounded)).monospacedDigit()
                    .foregroundColor(hot ? BW.honey : .white)
                Text(label).font(.system(size: 12)).foregroundColor(BW.soft).lineLimit(1).minimumScaleFactor(0.8)
            }
            Spacer(minLength: 0)
        }
    }
}

struct DayBars: View {
    let days: [BWDay]
    var body: some View {
        GeometryReader { g in
            let hi = max(1, days.map(\.cieli).max() ?? 1)
            let bw = max(4, min(10, g.size.width / CGFloat(max(days.count, 1)) / 2))
            HStack(alignment: .bottom, spacing: 0) {
                ForEach(Array(days.enumerated()), id: \.offset) { i, d in
                    let last = i == days.count - 1
                    Capsule()
                        .fill(last ? BW.honey : (d.cieli > 0 ? BW.blue : Color.white.opacity(0.18)))
                        .frame(width: bw, height: max(bw, g.size.height * CGFloat(d.cieli) / CGFloat(hi)))
                    if !last { Spacer(minLength: 0) }
                }
            }
            .frame(maxHeight: .infinity, alignment: .bottom)
        }
        .accessibilityLabel("Cieli al giorno, ultimi 14 giorni")
    }
}

struct RowLine: View {
    let symbol: String
    let row: BWRow
    var body: some View {
        HStack(alignment: .top, spacing: 8) {
            Image(systemName: symbol).font(.system(size: 13, weight: .semibold)).foregroundColor(BW.honey).frame(width: 16)
            VStack(alignment: .leading, spacing: 1) {
                HStack(spacing: 4) {
                    Text(row.title).font(.system(size: 13, weight: .semibold)).foregroundColor(.white).lineLimit(1)
                    Spacer(minLength: 4)
                    if let at = row.at { Text(at, style: .relative).font(.system(size: 11)).foregroundColor(BW.dim).lineLimit(1).fixedSize() }
                }
                Text(row.sub).font(.system(size: 12)).foregroundColor(BW.soft).lineLimit(1)
            }
        }
    }
}

struct BWWidgetView: View {
    @Environment(\.widgetFamily) var family
    let entry: BWEntry

    var body: some View {
        content.bwBackground(accessory: isAccessory)
    }

    private var isAccessory: Bool {
        switch family {
        case .accessoryInline, .accessoryRectangular, .accessoryCircular: return true
        default: return false
        }
    }

    @ViewBuilder private var content: some View {
        if let d = entry.data {
            switch family {
            case .accessoryInline: Text("Beeweat \(BW.n(d.api)) api · \(d.segnalazioni) segn.")
            case .accessoryRectangular: lockRect(d)
            case .systemMedium: medium(d)
            case .systemLarge: large(d)
            default: small(d)
            }
        } else {
            empty
        }
    }

    // Senza chiave: l'admin deve aprire l'app una volta con il suo account.
    @ViewBuilder private var empty: some View {
        if isAccessory {
            Text("Beeweat: apri l'app")
        } else {
            VStack(spacing: 10) {
                HexIcon(size: 44, symbol: "person.3.fill")
                Text("Apri Beeweat con il tuo account amministratore")
                    .font(.system(size: 13, weight: .semibold)).multilineTextAlignment(.center).foregroundColor(.white)
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
        }
    }

    private func staleNote() -> some View {
        Group {
            if entry.state == .stale, let at = entry.data?.ora {
                HStack(spacing: 4) { Image(systemName: "wifi.slash"); Text(at, style: .relative) }
                    .font(.system(size: 11)).foregroundColor(BW.dim)
            }
        }
    }

    private func small(_ d: BWData) -> some View {
        VStack(alignment: .leading, spacing: 2) {
            HStack(alignment: .top) { HexIcon(size: 36, symbol: "person.3.fill"); Spacer(); staleNote() }
            Spacer(minLength: 0)
            Text("Api registrate").font(.system(size: 13)).foregroundColor(BW.soft)
            Text(BW.n(d.api)).font(.system(size: 32, weight: .bold, design: .rounded)).foregroundColor(.white).minimumScaleFactor(0.7).lineLimit(1)
            if d.segnalazioni > 0 {
                Label("\(d.segnalazioni) " + (d.segnalazioni == 1 ? "segnalazione" : "segnalazioni"), systemImage: "exclamationmark.triangle.fill")
                    .font(.system(size: 12, weight: .semibold)).foregroundColor(BW.honey).lineLimit(1)
            } else {
                Text("+\(BW.n(d.api7)) in 7 giorni").font(.system(size: 12)).foregroundColor(BW.soft).lineLimit(1)
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
    }

    private func medium(_ d: BWData) -> some View {
        HStack(alignment: .top, spacing: 14) {
            VStack(alignment: .leading, spacing: 2) {
                HexIcon(size: 36, symbol: "person.3.fill")
                Spacer(minLength: 0)
                Text("Api registrate").font(.system(size: 13)).foregroundColor(BW.soft)
                Text(BW.n(d.api)).font(.system(size: 30, weight: .bold, design: .rounded)).foregroundColor(.white).minimumScaleFactor(0.7).lineLimit(1)
                Text("+\(BW.n(d.api7)) in 7 giorni").font(.system(size: 12)).foregroundColor(BW.soft).lineLimit(1)
            }
            .frame(width: 118, alignment: .leading)
            VStack(alignment: .leading, spacing: 6) {
                Kpi(symbol: "camera.fill", value: d.cieli24, label: "cieli in 24 ore")
                Kpi(symbol: d.segnalazioni > 0 ? "exclamationmark.triangle.fill" : "checkmark", value: d.segnalazioni, label: "segnalazioni aperte", hot: d.segnalazioni > 0)
                Kpi(symbol: "nosign", value: d.sospese, label: "api sospese")
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }

    private func large(_ d: BWData) -> some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack {
                Text("Beeweat · Panoramica").font(.system(size: 15, weight: .semibold)).foregroundColor(.white)
                Spacer()
                staleNote()
            }
            HStack(spacing: 12) {
                HexIcon(size: 46, symbol: "person.3.fill")
                VStack(alignment: .leading, spacing: 0) {
                    Text("Api registrate · +\(BW.n(d.api7)) in 7 giorni").font(.system(size: 12)).foregroundColor(BW.soft).lineLimit(1)
                    Text(BW.n(d.api)).font(.system(size: 30, weight: .bold, design: .rounded)).foregroundColor(.white).lineLimit(1)
                }
                Spacer(minLength: 0)
            }
            if d.giorni.count > 1 {
                VStack(alignment: .leading, spacing: 4) {
                    HStack {
                        Text("Cieli al giorno").font(.system(size: 12)).foregroundColor(BW.soft)
                        Spacer()
                        Text("\(d.giorni.last?.cieli ?? 0) oggi").font(.system(size: 12, weight: .semibold)).foregroundColor(BW.honey)
                    }
                    DayBars(days: d.giorni).frame(height: 30)
                }
            }
            LazyVGrid(columns: [GridItem(.flexible(), spacing: 10), GridItem(.flexible())], alignment: .leading, spacing: 6) {
                Kpi(symbol: "cloud.sun.fill", value: d.cieli, label: "cieli in tutto")
                Kpi(symbol: d.segnalazioni > 0 ? "exclamationmark.triangle.fill" : "checkmark", value: d.segnalazioni, label: "segnalazioni", hot: d.segnalazioni > 0)
                Kpi(symbol: "nosign", value: d.sospese, label: "api sospese")
                Kpi(symbol: "calendar", value: d.eventi30, label: "eventi in 30 gg")
            }
            VStack(alignment: .leading, spacing: 6) {
                if let r = d.segnalazioniAperte.first { RowLine(symbol: "exclamationmark.triangle.fill", row: r) }
                if let m = d.assistenza.first { RowLine(symbol: "bubble.left.fill", row: m) }
                if d.segnalazioniAperte.isEmpty, let a = d.nuoveApi.first { RowLine(symbol: "person.badge.plus", row: a) }
            }
            Spacer(minLength: 0)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }

    private func lockRect(_ d: BWData) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            Text("Beeweat").font(.system(size: 15, weight: .semibold))
            Text("\(BW.n(d.api)) api · \(d.cieli24) cieli 24h").font(.system(size: 14)).lineLimit(1).minimumScaleFactor(0.7)
            Text(d.segnalazioni > 0 ? "\(d.segnalazioni) segnalazioni aperte" : "Nessuna segnalazione").font(.system(size: 14)).foregroundColor(.secondary).lineLimit(1)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}

extension View {
    @ViewBuilder func bwBackground(accessory: Bool) -> some View {
        if #available(iOSApplicationExtension 17.0, *) {
            if accessory { containerBackground(for: .widget) { Color.clear } }
            else { containerBackground(for: .widget) { BW.navy } }
        } else {
            if accessory { self } else { padding().background(BW.navy) }
        }
    }
}

// MARK: - Widget

@main
struct BeeweatAdminWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: BWShared.widgetKind, provider: BWProvider()) { entry in
            BWWidgetView(entry: entry)
        }
        .configurationDisplayName("Beeweat · Area riservata")
        .description("Panoramica, segnalazioni e Assistenza per gli amministratori.")
        .supportedFamilies([.systemSmall, .systemMedium, .systemLarge, .accessoryRectangular, .accessoryInline])
    }
}
