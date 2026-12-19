export const links = [
  "Projects",
  "Equipment",
  "Expertise",
  "Experience",
  "About",
];
const contact = {
  email: "ashilakaedwin@gmail.com",
  chat: "https://wa.me/254769058951",
  github: "https://github.com/CaLLmeeDdY",
};

const fieldBuild = {
  url: "https://github.com/CaLLmeeDdY/ashilaka-portfolio-/releases/download/v4.0.0-field.1/NETASH_OS-4.0.0-4000.apk",
  sha256: "853e09a29015caca98d3c82aa2b4a7cb3c7d50183b52d4582e0479feaffdb84a",
};
const testFlight = "";
const captures = [
  [
    "diagnostics",
    "Speed & latency",
    "Run SPEED to measure download and upload rates. Open Details in v4 to see how much delay rises under load.",
  ],
  [
    "dashboard",
    "Connection overview",
    "Check Wi-Fi signal, gateway and addressing. Start PING to watch latency and packet loss as you move around the site.",
  ],
  [
    "workspace",
    "Field Sites",
    "Save a location with a Wi-Fi reading and notes, even offline. Find the nearest saved site and open directions in Google Maps.",
  ],
  [
    "recon",
    "Device discovery",
    "On a network you manage, see which devices respond and review the details they advertise.",
  ],
  [
    "tools",
    "Field tools",
    "Open the drawer to calculate a subnet, trace a route or revisit a previous diagnostic result.",
  ],
];
const services = [
  [
    "Network infrastructure",
    "I plan the physical topology, route structured cabling and organize racks and optical distribution frames (ODFs).",
  ],
  [
    "Fiber optics & rigging",
    "I route and splice fiber, rig cable runs and maintain physical links in the field.",
  ],
  [
    "Wireless networks",
    "I install access points, configure controllers and troubleshoot coverage and connection issues.",
  ],
  [
    "CCTV & surveillance",
    "I install cameras and configure network and digital video recorders for institutional sites.",
  ],
  [
    "Network operations",
    "I configure MikroTik systems, diagnose connectivity faults and support day-to-day network operations.",
  ],
  [
    "ICT consultancy",
    "I assess existing infrastructure, recommend equipment and plan deployments around site requirements.",
  ],
  [
    "Technical leadership",
    "I plan installations, coordinate field teams and supervise work on site.",
  ],
  [
    "Web development",
    "I design and build mobile-friendly portfolios and business websites that clients can update themselves.",
  ],
  [
    "Software development",
    "I build Android diagnostic tools and web utilities for networking technicians under the NETASH name.",
  ],
];
const equipment = [
  [
    "Router",
    "Dual-band router",
    "Routes traffic between the local network and the internet. The blue WAN port connects to the upstream modem or ONT.",
    "WAN + 4 LAN",
    "NAT · DHCP",
  ],
  [
    "Switch",
    "8-port PoE switch",
    "Connects wired devices and delivers power to compatible cameras and access points over the same Ethernet cable.",
    "8 × RJ45",
    "VLAN · PoE",
  ],
  [
    "CCTV camera",
    "IP bullet camera",
    "Sends video to a network recorder. Infrared emitters around the lens illuminate the scene in low light.",
    "Infrared",
    "IP video · PoE",
  ],
  [
    "Access point",
    "Wireless access point",
    "Extends a wired network over Wi-Fi. Ceiling placement helps distribute coverage across the room.",
    "Ceiling mount",
    "Wi-Fi · PoE",
  ],
];

export const original = {
  ...{
    first: "Edwin",
    last: "Ashilaka Ouma",
    role: "Lead Network Technician, ICT Consultant & Web Developer",
    location: "Based in Kenya",
    intro:
      "I build fibre and wireless networks, design portfolios and business websites, and develop NETASH_OS for technicians in the field.",
    portrait: "/avatar-clean.jpg",
    about:
      "I’m Edwin Ashilaka Ouma, a networking professional based in Kenya. Most of my work starts at the physical layer, following a cable route, organizing a rack or tracking a fault back to a connection.",
    more: "That work shapes what I build in software. NETASH_OS brings the checks I rely on into one mobile toolkit.",
    title: "Behind NETASH",
    hello: "Let’s talk about your project",
    invite:
      "Tell me about your site, what you’re building or the issue you’re trying to solve.",
    work: "When a client reports slow Wi-Fi, I use NETASH_OS to check the signal, measure speed and see whether a busy connection is adding delay. I can save the reading with the site and compare it on my next visit.",
    hub: "In v4, sign in to sync private site records between phones. You can also join the Technician Hub by listing your name and specialty.",
    serviceIntro:
      "From fibre installation and network support to websites for professionals and small businesses.",
    version: "Android 7+ · v4.0.0 field beta · 69.2 MB",
    button: "Download v4 APK",
    notes:
      "https://github.com/CaLLmeeDdY/ashilaka-portfolio-/releases/tag/v4.0.0-field.1",
    experience: [
      [
        "ISP infrastructure",
        "Across three internet service providers, I’ve worked on fiber splicing, rigging and physical network deployment.",
      ],
      [
        "Institutional sites",
        "I’ve connected access points and cameras to the wired network, then configured the controllers and video recorders.",
      ],
      [
        "Field leadership",
        "As a lead technician, I plan the order of work, coordinate crews and supervise installations on site.",
      ],
    ],
    accent: "#4ee7ed",
    background: "#060b10",
    rain: "#00e5ff",
    speed: 1,
    density: 19,
    matrix: true,
    font: "System",
    light: false,
    hidden: [],
    order: ["projects", "equipment", "expertise", "experience", "about"],
    extra: [],
    social: [],
    seo: "Edwin Ashilaka Ouma | Lead Network Technician, ICT Consultant & Web Developer",
    description:
      "Edwin Ashilaka Ouma is a Kenyan network technician, ICT consultant and web developer building portfolios, business websites and NETASH_OS.",
    photos: ["", "", "", "", ""],
  },
  ...contact,
  ...fieldBuild,
  testFlight,
  services,
  captures,
  equipment,
};
