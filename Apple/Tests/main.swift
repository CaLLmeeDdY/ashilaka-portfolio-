import Foundation
let subnet = Subnet("192.168.7.192/23")!
precondition(subnet.network=="192.168.6.0" && subnet.last=="192.168.7.255" && subnet.usable==510)
precondition(Subnet("10.0.0.1/32")?.usable==1)
precondition(Subnet("10.0.0.1/31")?.usable==2)
precondition(Subnet("10.0.0.1/0")?.usable==4294967294)
for bad in ["x","1.0.0.1/33","1.1.1/12","256.0.0.1/0"] {precondition(Subnet(bad)==nil)}
var site = Site()
precondition(!site.valid)
site.name="Example"
precondition(site.valid)
site.latitude="-1"
precondition(!site.valid)
site.longitude="37"
precondition(site.valid)
let decoded = try JSONDecoder().decode(Site.self,from:JSONEncoder().encode(site))
precondition(site==decoded)
site.longitude="181"
precondition(!site.valid)
print("NETASH core checks passed")
