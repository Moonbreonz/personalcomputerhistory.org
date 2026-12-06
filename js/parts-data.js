// Part history shown in the 3D explorer's side panel when you click a part.
// Scope: 1980 to 2026. Anything earlier belongs in the historical context on /why-it-matters.
//
// Each entry:
//   text   - your own writing, or (when "by" is set) an exact quote from the source.
//            Starts with "PLACEHOLDER:" while it is still in Claude's wording (shows a Draft badge).
//   by     - only for quotes: who said it. The panel shows the text in quotation marks with "— by".
//            Quotes must be copied word for word from the source page; use "…" for cut words.
//   source - link to the source for this entry. Leave "" until you have one (shows "Source needed").
//            Add the full citation to /sources too.
const EBSCO_IBM = "https://www.ebsco.com/research-starters/computer-science/ibm-introduces-its-personal-computer/";
const TOMS_1080TI = "https://www.tomshardware.com/reviews/nvidia-geforce-gtx-1080-ti,4972.html";
const TOMS_RAM = "https://www.tomshardware.com/pc-components/ram/memory-prices-climb-500-percent-in-12-months-up-to-10x-the-lowest-ever-tracked-prices-128gb-of-ddr5-now-usd3-399";
// Quoted sources
const IBM_TECHREF = "https://bitsavers.org/pdf/ibm/pc/pc/6025008_PC_Technical_Reference_Aug81.pdf";
const IBM_HISTORY = "https://www.ibm.com/history/personal-computer";
const INTEL_ATX = "https://www.bitsavers.org/pdf/intel/ATX/ATX_Specification_1.1_199602.pdf";
const CHM_1980 = "https://www.computerhistory.org/timeline/1980/";
const CHM = "Computer History Museum";

export const parts = {
  case: {
    name: "Case",
    summary: "The chassis that holds, cools and protects every component.",
    history: [
      { year: 1981, title: "IBM Personal Computer system unit", source: IBM_TECHREF, by: "IBM, Personal Computer Technical Reference (1981)",
        text: "The System Unit houses the microprocessor, Read-Only Memory (ROM), Read/Write Memory, Power Supply, and System Expansion Slots for the attachment of up to five options." },
      { year: 1995, title: "ATX cases", source: INTEL_ATX, by: "Intel, ATX Specification",
        text: "ATX defines a stacked I/O area to the rear of the chassis which is 6.25 inches (158mm) wide by 1.75 inches (44.5mm) tall." },
      { year: 2017, title: "Tempered glass", source: "https://www.pcgamer.com/bitfenix-case-brings-tempered-glass-to-the-masses-with-affordable-60-price-tag/", by: "Paul Lilly, PC Gamer",
        text: "Side panel windows are common among cases, though more recently case makers have been pushing tempered glass." },
    ],
  },
  cpu: {
    name: "CPU",
    summary: "The processor that executes program instructions.",
    history: [
      { year: 1981, title: "Intel 8088", source: "https://www.intel.com/content/www/us/en/history/virtual-vault/articles/the-8086-and-the-ibm-pc.html", by: "Intel",
        text: "An Intel processor — the 8088, a variant of the 8086 — served as the central processing unit for the revolutionary platform, laying the groundwork for Intel to chart the course of personal computing for decades to come." },
      { year: 2005, title: "Dual-core desktop CPUs", source: "https://www.intel.com/pressroom/archive/releases/2005/20050418comp.htm",
        text: "Intel's Pentium D established dual core processing as a standard for computing." },
      { year: 2020, title: "Apple M1", source: "https://www.chargedmagazine.org/the-apple-m1-chip-a-breakthrough-in-personal-computing/",
        text: "Desktop level performance in a laptop, demonstrating how efficient personal computers are becoming." },
    ],
  },
  gpu: {
    name: "Graphics Card",
    summary: "Renders images, video and 3D graphics.",
    history: [
      { year: 1999, title: "NVIDIA GeForce 256", source: "https://blogs.nvidia.com/blog/first-gpu-gaming-ai/",
        text: "The world's first GPU (graphics processing unit) that established the baseline for computing yet to come." },
      { year: 2017, title: "GeForce GTX 1080 Ti", source: TOMS_1080TI,
        text: "A major leap in consumer GPU performance, praised for its future-proofing and 4K gaming potential." },
      { year: 2018, title: "NVIDIA RTX 20 series", source: "https://nvidianews.nvidia.com/news/10-years-in-the-making-nvidia-brings-real-time-ray-tracing-to-gamers-with-geforce-rtx", by: "NVIDIA",
        text: "NVIDIA today unveiled the GeForce RTX series, the first gaming GPUs based on the new NVIDIA Turing architecture and the NVIDIA RTX platform, which fuses next-generation shaders with real-time ray tracing and all-new AI capabilities." },
    ],
  },
  cooler: {
    name: "CPU Cooler",
    summary: "Moves heat away from the processor so it can run at full speed.",
    history: [
      { year: 1993, title: "Fan-topped heatsinks", source: "https://www.edn.com/edn-01-20-94-cooling-hot-microprocessor/", by: "Dan Strassberg, EDN (1994)",
        text: "The initial versions of Intel's Pentium dissipate as much as 16W. … In small systems, the hard work has traditionally involved adding heat sinks and fans." },
      { year: 2004, title: "Heat-pipe coolers", source: "https://silentpcreview.com/thermalright-xp-120-1st-120mm-fan-cpu-heatsink/", by: "Ralf Hutter, Silent PC Review (2004)",
        text: "With Intel CPUs far exceeding the 100W mark, you knew it was going to come to this, sooner or later: A massive heatsink designed to work with a 120mm fan for a new level of cooling. … Thin aluminum fins, a very large radiant surface, copper base and heatpipes." },
      { year: 2009, title: "All-in-one liquid coolers", source: "https://www.guru3d.com/review/corsair-h50-cpu-cooler-review/", by: "Hilbert Hagedoorn, Guru3D (2009)",
        text: "A simple to install all-in-one kit that has good looks, decent performance, is not noisy... and remains affordable. This kit is 100% enclosed, doing away with the need for refilling or messy coolants being a danger to your computer's internal parts." },
    ],
  },
  ram: {
    name: "Memory (RAM)",
    summary: "Fast, temporary storage for data the CPU is actively using.",
    history: [
      { year: 1981, title: "16 KB in the IBM Personal Computer", source: IBM_HISTORY, by: "IBM",
        text: "On August 12, 1981, Estridge unveiled the IBM PC at New York’s Waldorf Hotel. Priced at USD 1,565, it had 16 kilobytes of RAM and no disk drive …" },
      { year: 2000, title: "DDR SDRAM", source: "https://www.eetimes.com/amd-says-ddr-platforms-are-ready-to-roll-with-new-athlon-chip-set/", by: "EE Times (2000)",
        text: "… Advanced Micro Devices Inc. today claimed to be the first chip supplier to offer a PC platform supporting double data rate (DDR) memory. … 'Fundamentally, DDR memory technology doubles a PC's available memory data transfer rate, at comparable costs to today's SDRAM solutions,' said Richard Heye, vice president and general manager of AMD's Microprocessor Division …" },
      { year: 2026, title: "The RAM price spike", source: TOMS_RAM,
        text: "RAM prices climb over 500% in 12 months as data centers require exponential amounts of RAM, leading some personal computer builders to move to older generations of hardware to save resources." },
    ],
  },
  storage: {
    name: "Storage",
    summary: "Long-term storage for the OS, programs and files.",
    history: [
      { year: 1980, title: "Seagate ST-506", source: CHM_1980, by: CHM,
        text: "Seagate Technology creates the first hard disk drive for microcomputers, the ST506. The disk held 5 megabytes of data, five times as much as a standard floppy disk, and fit in the space of a floppy disk drive." },
      { year: 2008, title: "Consumer SSDs", source: "https://www.hp.com/in-en/tech-takes/components/guide/why-ssds-replacing-hdds.html",
        text: "Affordable, more reliable, and faster SSDs begin replacing long time used HDDs for storage." },
      { year: 2011, title: "NVMe specification", source: "https://www.nvmexpress.org/wp-content/uploads/NVMe_Overview.pdf", by: "NVM Express",
        text: "Designed to move beyond the dark ages of hard disk drive technology, NVMe is built from the ground up for non-volatile memory (NVM) technologies." },
    ],
  },
  motherboard: {
    name: "Motherboard",
    summary: "The main circuit board that connects every component.",
    history: [
      { year: 1981, title: "IBM Personal Computer 5150 planar", source: EBSCO_IBM,
        text: "Prior to 1981, personal computer parts were not replaceable or standardized inside computers. The IBM Personal Computer (Model 5150) created the first standardization of parts." },
      { year: 1995, title: "ATX form factor", source: INTEL_ATX, by: "Intel, ATX Specification",
        text: "ATX is an evolution of the popular Baby-AT form-factor defined to address four major areas of improvement over today’s predominant form-factors: enhanced ease-of-use, better support for current and future I/O, better support for current and future processor technology, and reduction in total system cost." },
      { year: 2003, title: "Intel Centrino", source: "https://www.intel.com/pressroom/archive/releases/2003/20030312comp.htm",
        text: "Intel's Centrino platform integrated networking, a dedicated mobile CPU, and chipset power management directly into a computer's motherboard, shifting personal computing away from stationary desktops." },
    ],
  },
  psu: {
    name: "Power Supply",
    summary: "Converts wall power into the voltages the components need.",
    history: [
      { year: 1981, title: "IBM Personal Computer power supply", source: IBM_TECHREF, by: "IBM, Personal Computer Technical Reference (1981)",
        text: "The system DC power supply is a 63.5 watt, 4 voltage level switching regulator. It is integrated into the System Unit and supplies power for the System Unit, its options, and the keyboard." },
      { year: 1995, title: "ATX power supply", source: INTEL_ATX, by: "Intel, ATX Specification",
        text: "… with the introduction of new operating systems, such as Microsoft Windows 95, that support the ability to power down the system from software, a soft-power connector will increasingly become a requirement." },
      { year: 2004, title: "80 PLUS program", source: "https://calmta.org/wp-content/uploads/2025/04/80-PLUS-Case-Study-Handout-072624.pdf", by: "California Market Transformation Administrator",
        text: "The 80 PLUS program, which started in 2004, created specifications for efficient computer power supply units (PSUs) that have expanded to become the industry standards still in force today …" },
    ],
  },
};

// Flattened, year-sorted list of every part event.
export const allEvents = Object.entries(parts)
  .flatMap(([id, p]) => p.history.map((h) => ({ ...h, partId: id, partName: p.name })))
  .sort((a, b) => a.year - b.year);
