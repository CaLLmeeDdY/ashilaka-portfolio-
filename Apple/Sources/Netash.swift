import SwiftUI
import CoreLocation
import Network
import MapKit

@main
struct NetashApp: App {
    @StateObject private var store = FieldStore()
    var body: some Scene {
        WindowGroup {
            TabView {
                Connection().tabItem { Label("Check",systemImage:"waveform.path.ecg") }
                FieldList().tabItem { Label("Field Sites",systemImage:"mappin.and.ellipse") }
                Calculator().tabItem { Label("Subnet",systemImage:"network") }
            }
            .environmentObject(store)
            .preferredColorScheme(.dark)
            .tint(.mint)
        }
    }
}

@MainActor
final class FieldStore: NSObject, ObservableObject, CLLocationManagerDelegate {
    @Published private(set) var records = [Site]()
    @Published private(set) var fix: CLLocation?
    @Published var notice = ""
    @Published var locating = false
    private let gps = CLLocationManager()
    private let file = URL.applicationSupportDirectory.appending(path:"sites.json")
    private var readable = true

    override init() {
        super.init()
        gps.delegate = self
        gps.desiredAccuracy = kCLLocationAccuracyNearestTenMeters
        guard FileManager.default.fileExists(atPath:file.path) else { return }
        do { records = try JSONDecoder().decode([Site].self,from:Data(contentsOf:file)) }
        catch { readable = false; notice = "Cannot read your saved sites. Storage is locked to avoid overwriting them. Unlock the device and reopen the app." }
    }
    func commit(_ next: [Site]) -> Bool {
        guard readable else { return false }
        do {
            try FileManager.default.createDirectory(at:file.deletingLastPathComponent(),withIntermediateDirectories:true)
            try JSONEncoder().encode(next).write(to:file,options:[.atomic,.completeFileProtection])
            records = next; notice = ""; return true
        } catch { notice = "Could not save changes. Check space and try again."; return false }
    }
    func locate() {
        fix = nil; locating = true
        switch gps.authorizationStatus {
        case .notDetermined: gps.requestWhenInUseAuthorization()
        case .authorizedAlways, .authorizedWhenInUse: gps.requestLocation()
        default: fail()
        }
    }
    func fail() { locating = false; fix = nil; notice = "No location fix. Enter coordinates manually or check location permission." }
    func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) {
        if locating && manager.authorizationStatus != .notDetermined { locate() }
    }
    func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) { fail() }
    func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
        guard let last = locations.last, last.horizontalAccuracy >= 0, abs(last.timestamp.timeIntervalSinceNow)<60 else {fail();return}
        locating = false; fix = last; if readable { notice = "" }
    }
    func distance(_ site: Site) -> Double {
        guard let fix, let (a,b) = site.point else { return .infinity }
        return fix.distance(from:CLLocation(latitude:a, longitude:b))
    }
}

struct FieldList: View {
    @EnvironmentObject var store: FieldStore
    @State private var edit: Site?
    @State private var query = ""
    @State private var remove: Site?
    var body: some View {
        NavigationStack {
            List {
                Section {
                    Button("New site", systemImage:"plus") { edit = Site() }
                    Button(store.locating ? "Locating…" : "Sort by distance",systemImage:"location") {store.locate()}.disabled(store.locating)
                    if let fix = store.fix { Text("Straight line from your fix at \(fix.timestamp.formatted(date:.omitted,time:.standard))").font(.caption) }
                    if !store.notice.isEmpty { Text(store.notice).foregroundStyle(.orange) }
                } footer: { Text("Records stay on this device. Avoid passwords and sensitive information.") }
                ForEach(store.records.filter { query.isEmpty || ($0.name+" "+$0.note).localizedCaseInsensitiveContains(query) }
                    .sorted { store.fix == nil ? $0.date > $1.date : store.distance($0) < store.distance($1) }) { site in
                    VStack(alignment:.leading, spacing:8) {
                        Button(site.name) {edit = site}.font(.headline)
                        if !site.note.isEmpty { Text(site.note) }
                        Text(site.date.formatted()).font(.caption)
                        if store.distance(site).isFinite {Text("\(Int(store.distance(site))) m away").foregroundStyle(.mint)}
                        if let (a,b) = site.point {
                            Button("Open in Apple Maps",systemImage:"map") {
                                let pin = MKMapItem(placemark: MKPlacemark(coordinate:.init(latitude:a,longitude:b)))
                                pin.openInMaps()
                            }
                        }
                    }.buttonStyle(.borderless).swipeActions { Button("Delete",role:.destructive) {remove = site} }
                }
            }.navigationTitle("Field Sites").searchable(text:$query)
            .sheet(item:$edit) { site in EditSite(site:site) }
            .alert("Delete this site?",isPresented:Binding(get:{remove != nil},set:{if !$0 {remove=nil}}),presenting:remove) { site in
                Button("Delete",role:.destructive) { _ = store.commit(store.records.filter { $0.id != site.id }) }
                Button("Cancel",role:.cancel) {}
            }
        }
    }
}

struct EditSite: View {
    @EnvironmentObject var store: FieldStore
    @Environment(\.dismiss) var dismiss
    @State var site: Site
    @State private var waiting = false
    var body: some View {
        NavigationStack {
            Form {
                TextField("Site name (72 characters)",text:$site.name)
                TextField("Notes and measurements",text:$site.note,axis:.vertical).lineLimit(3...9)
                Section("Optional coordinates") {
                    Button(store.locating ? "Locating…" : "Use current position") {waiting=true;store.locate()}.disabled(store.locating)
                    TextField("Latitude",text:$site.latitude).keyboardType(.numbersAndPunctuation)
                    TextField("Longitude",text:$site.longitude).keyboardType(.numbersAndPunctuation)
                    if !store.notice.isEmpty {Text(store.notice).foregroundStyle(.orange)}
                }
                if !site.valid { Text("Use a name up to 72 characters, notes up to 1,200 characters and either two valid coordinates or neither.").font(.caption) }
            }.navigationTitle("Site reading")
            .onChange(of:store.locating) { _, active in
                if !active && waiting {
                    waiting = false
                    if let point = store.fix?.coordinate {site.latitude=String(point.latitude);site.longitude=String(point.longitude)}
                }
            }
            .toolbar {
                ToolbarItem(placement:.cancellationAction) { Button("Cancel"){dismiss()} }
                ToolbarItem(placement:.confirmationAction) {
                    Button("Save") {
                        site.date=Date()
                        if store.commit([site]+store.records.filter{$0.id != site.id}) { dismiss() }
                    }.disabled(!site.valid || store.locating)
                }
            }
        }
    }
}

struct Calculator: View {
    @State private var cidr = "192.168.1.10/24"
    var body: some View {
        NavigationStack {
            Form {
                Section("IPv4 address / prefix") {
                    TextField("IPv4/CIDR",text:$cidr).keyboardType(.numbersAndPunctuation).autocorrectionDisabled()
                }
                if let s = Subnet(cidr) {
                    LabeledContent("Network",value:s.network)
                    LabeledContent("Mask",value:s.mask)
                    LabeledContent("Last address",value:s.last)
                    LabeledContent("Usable addresses",value:String(s.usable))
                } else {Text("Enter a valid IPv4 address with a prefix from /0 to /32.")}
            }.navigationTitle("Subnet")
        }
    }
}

struct Connection: View {
    @State private var network = "Checking…"
    @State private var monitor = NWPathMonitor()
    @State private var result = "—"
    @State private var running = false
    @State private var history = [Int]()
    var body: some View {
        NavigationStack {
            List {
                Section("Connection") {
                    Label(network,systemImage:"network")
                    Text(result).font(.largeTitle.monospacedDigit()).foregroundStyle(.mint)
                    Button(running ? "Checking…" : "Check connection",systemImage:"waveform.path.ecg") {
                        running = true
                        Task {
                            defer {running=false}
                            do {
                                guard let url = URL(string:"https://netash.co.ke/iphone/check.txt?t="+UUID().uuidString) else {return}
                                let start = ProcessInfo.processInfo.systemUptime
                                let (data,response) = try await URLSession.shared.data(for:URLRequest(url:url,cachePolicy:.reloadIgnoringLocalCacheData,timeoutInterval:8))
                                guard (response as? HTTPURLResponse)?.statusCode == 200,
                                      String(decoding:data,as:UTF8.self).trimmingCharacters(in:.whitespacesAndNewlines)=="NETASH_OK" else {throw URLError(.badServerResponse)}
                                let ms = max(1,Int((ProcessInfo.processInfo.systemUptime-start)*1000))
                                result="\(ms) ms";history.insert(ms,at:0);history=Array(history.prefix(10))
                            } catch {result="Unavailable"}
                        }
                    }.disabled(running)
                    Text("HTTPS response time to netash.co.ke, including connection setup. This is not an ICMP ping.").font(.caption)
                }
                Section("This session") {
                    ForEach(history.indices,id:\.self) {i in Text("\(history[i]) ms")}
                }
            }.navigationTitle("NETASH_OS")
        }.onAppear {
            let next = NWPathMonitor()
            monitor = next
            next.pathUpdateHandler = {path in
                let label = path.status != .satisfied ? "Offline" : path.usesInterfaceType(.wifi) ? "Wi-Fi" : path.usesInterfaceType(.cellular) ? "Cellular" : "Connected"
                DispatchQueue.main.async {network=label}
            }
            next.start(queue:DispatchQueue(label:"ke.netash.connection"))
        }.onDisappear { monitor.cancel() }
    }
}
