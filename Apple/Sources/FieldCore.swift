import Foundation

struct Site: Identifiable, Codable, Equatable {
    var id = UUID()
    var name = ""
    var note = ""
    var latitude = ""
    var longitude = ""
    var date = Date()

    var point: (Double, Double)? {
        guard let a = Double(latitude), let b = Double(longitude),
              (-90...90).contains(a), (-180...180).contains(b) else { return nil }
        return (a,b)
    }
    var valid: Bool {
        !name.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty &&
        name.count <= 72 && note.count <= 1200 &&
        ((latitude.isEmpty && longitude.isEmpty) || point != nil)
    }
}

struct Subnet {
    let network: String
    let last: String
    let mask: String
    let usable: UInt64
    init?(_ cidr: String) {
        let parts = cidr.split(separator: "/", omittingEmptySubsequences: false)
        guard parts.count == 2, let prefix = Int(parts[1]), (0...32).contains(prefix),
              String(prefix) == String(parts[1]) else { return nil }
        let bytes = parts[0].split(separator: ".", omittingEmptySubsequences: false)
        guard bytes.count == 4 else { return nil }
        var value: UInt32 = 0
        for byte in bytes {
            guard let number = UInt8(byte), String(number) == String(byte) else { return nil }
            value = value << 8 | UInt32(number)
        }
        let bits = UInt32.max << (32 - prefix)
        func address(_ n: UInt32) -> String {
            [24,16,8,0].map { String((n >> $0) & 255) }.joined(separator: ".")
        }
        network = address(value & bits)
        last = address(value | ~bits)
        mask = address(bits)
        let size = UInt64(1) << (32-prefix)
        usable = prefix >= 31 ? size : size-2
    }
}
