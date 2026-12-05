// Part history shown in the 3D explorer's side panel when you click a part.
// Scope: 1980 to today. Anything earlier belongs in the historical context on history.html.
//
// Each entry:
//   text   - starts with "PLACEHOLDER:" while it is still in Claude's wording (shows a Draft badge).
//            Delete the prefix once it is your own writing.
//   source - link to the source for this entry (shows "Source"). Leave "" until you have one
//            (shows "Source needed"). Add the full citation to sources.html too.
const EBSCO_IBM = "https://www.ebsco.com/research-starters/computer-science/ibm-introduces-its-personal-computer/";
const TOMS_1080TI = "https://www.tomshardware.com/reviews/nvidia-geforce-gtx-1080-ti,4972.html";
const TOMS_RAM = "https://www.tomshardware.com/pc-components/ram/memory-prices-climb-500-percent-in-12-months-up-to-10x-the-lowest-ever-tracked-prices-128gb-of-ddr5-now-usd3-399";

export const parts = {
  case: {
    name: "Case",
    summary: "The chassis that holds, cools and protects every component.",
    history: [
      { year: 1981, title: "IBM Personal Computer desktop chassis", source: EBSCO_IBM,
        text: "PLACEHOLDER: A flat steel box with the monitor sitting on top set the early personal computer look." },
      { year: 1995, title: "ATX cases", source: "",
        text: "PLACEHOLDER: The ATX standard fixed the rear I/O panel and mounting points that cases still use." },
      { year: 2010, title: "Bottom PSU and cable routing", source: "",
        text: "PLACEHOLDER: Bottom-mounted power supplies and cut-outs behind the motherboard tray become standard." },
      { year: 2017, title: "Tempered glass", source: "",
        text: "PLACEHOLDER: Glass side panels and PSU shrouds turn the case into a showcase." },
    ],
  },
  cpu: {
    name: "CPU",
    summary: "The processor that executes program instructions.",
    history: [
      { year: 1981, title: "Intel 8088", source: "",
        text: "PLACEHOLDER: The processor inside the IBM Personal Computer, running at 4.77 MHz. Its x86 family is still used today." },
      { year: 1993, title: "Intel Pentium", source: "",
        text: "PLACEHOLDER: Superscalar design that could execute two instructions per clock." },
      { year: 2005, title: "Dual-core desktop CPUs", source: "https://www.intel.com/pressroom/archive/releases/2005/20050418comp.htm",
        text: "Intel's Pentium D established dual core processing as a standard for computing." },
      { year: 2017, title: "AMD Ryzen", source: "",
        text: "PLACEHOLDER: Zen architecture pushes 8-core CPUs into the mainstream." },
      { year: 2020, title: "Apple M1", source: "https://www.chargedmagazine.org/the-apple-m1-chip-a-breakthrough-in-personal-computing/",
        text: "Desktop level performance in a laptop, demonstrating how efficient personal computers are becoming." },
    ],
  },
  gpu: {
    name: "Graphics Card",
    summary: "Renders images, video and 3D graphics.",
    history: [
      { year: 1981, title: "IBM MDA & CGA", source: "",
        text: "PLACEHOLDER: The original IBM Personal Computer display adapters: text-only MDA and 4-color CGA." },
      { year: 1996, title: "3dfx Voodoo", source: "",
        text: "PLACEHOLDER: Dedicated 3D accelerator that defined early personal computer 3D gaming." },
      { year: 1999, title: "NVIDIA GeForce 256", source: "https://blogs.nvidia.com/blog/first-gpu-gaming-ai/",
        text: "The world's first GPU (graphics processing unit) that established the baseline for computing yet to come." },
      { year: 2006, title: "GeForce 8800 GTX", source: "",
        text: "PLACEHOLDER: Unified shader architecture; CUDA opens GPUs to general computing." },
      { year: 2017, title: "GeForce GTX 1080 Ti", source: TOMS_1080TI,
        text: "A major leap in consumer GPU performance, praised for its future-proofing and 4K gaming potential." },
      { year: 2018, title: "NVIDIA RTX 20 series", source: "",
        text: "PLACEHOLDER: Dedicated hardware for real-time ray tracing reaches consumers." },
    ],
  },
  cooler: {
    name: "CPU Cooler",
    summary: "Moves heat away from the processor so it can run at full speed.",
    history: [
      { year: 1989, title: "Passive heatsinks", source: "",
        text: "PLACEHOLDER: Chips like the Intel 486 began to need a bare aluminium heatsink." },
      { year: 1993, title: "Fan-topped heatsinks", source: "",
        text: "PLACEHOLDER: Hotter CPUs such as the Pentium made a small fan on the heatsink the norm." },
      { year: 2004, title: "Heat-pipe towers", source: "",
        text: "PLACEHOLDER: Copper heat pipes feeding tall fin stacks carry heat far from the CPU." },
      { year: 2009, title: "All-in-one liquid coolers", source: "",
        text: "PLACEHOLDER: Sealed, pre-filled water loops bring liquid cooling to ordinary builds." },
    ],
  },
  ram: {
    name: "Memory (RAM)",
    summary: "Fast, temporary storage for data the CPU is actively using.",
    history: [
      { year: 1981, title: "16 KB in the IBM Personal Computer", source: "",
        text: "PLACEHOLDER: The IBM Personal Computer ships with 16 KB of memory, expandable to 256 KB." },
      { year: 1993, title: "SDRAM", source: "",
        text: "PLACEHOLDER: Memory synchronized to the system clock for higher throughput." },
      { year: 2000, title: "DDR SDRAM", source: "",
        text: "PLACEHOLDER: Transfers data on both clock edges, doubling bandwidth." },
      { year: 2014, title: "DDR4", source: "",
        text: "PLACEHOLDER: Lower voltage and higher density for desktop platforms." },
      { year: 2021, title: "DDR5", source: "",
        text: "PLACEHOLDER: On-module power management and two sub-channels per DIMM." },
      { year: 2026, title: "The RAM price spike", source: TOMS_RAM,
        text: "RAM prices climb over 500% in 12 months as data centers require exponential amounts of RAM, leading some personal computer builders to move to older generations of hardware to save resources." },
    ],
  },
  storage: {
    name: "Storage",
    summary: "Long-term storage for the OS, programs and files.",
    history: [
      { year: 1980, title: "Seagate ST-506", source: "",
        text: "PLACEHOLDER: 5 MB, 5.25-inch drive that brought hard disks to microcomputers." },
      { year: 1991, title: "First flash SSD", source: "",
        text: "PLACEHOLDER: SunDisk ships a 20 MB flash-based solid-state drive." },
      { year: 2008, title: "Consumer SSDs", source: "https://www.hp.com/in-en/tech-takes/components/guide/why-ssds-replacing-hdds.html",
        text: "Affordable, more reliable, and faster SSDs begin replacing long time used HDDs for storage." },
      { year: 2011, title: "NVMe specification", source: "",
        text: "PLACEHOLDER: Protocol built for flash over PCIe, replacing SATA-era limits." },
    ],
  },
  motherboard: {
    name: "Motherboard",
    summary: "The main circuit board that connects every component.",
    history: [
      { year: 1981, title: "IBM Personal Computer 5150 planar", source: EBSCO_IBM,
        text: "Prior to 1981, personal computer parts were not replaceable or standardized inside computers. The IBM Personal Computer (Model 5150) created the first standardization of parts." },
      { year: 1995, title: "ATX form factor", source: "",
        text: "PLACEHOLDER: Intel's ATX standard; still the basis for most desktop boards." },
      { year: 2003, title: "Intel Centrino", source: "https://www.intel.com/pressroom/archive/releases/2003/20030312comp.htm",
        text: "Intel's Centrino platform integrated networking, a dedicated mobile CPU, and chipset power management directly into a computer's motherboard, shifting personal computing away from stationary desktops." },
      { year: 2003, title: "PCI Express", source: "",
        text: "PLACEHOLDER: Serial point-to-point expansion bus that replaced PCI and AGP." },
    ],
  },
  psu: {
    name: "Power Supply",
    summary: "Converts wall power into the voltages the components need.",
    history: [
      { year: 1981, title: "IBM Personal Computer power supply", source: "",
        text: "PLACEHOLDER: The original IBM Personal Computer shipped with a 63.5 W supply." },
      { year: 1995, title: "ATX power supply", source: "",
        text: "PLACEHOLDER: Soft power control lets the OS switch the machine off." },
      { year: 2004, title: "80 PLUS program", source: "",
        text: "PLACEHOLDER: Efficiency certification that pushed PSUs past 80% efficiency." },
    ],
  },
};

// Flattened, year-sorted list of every part event.
export const allEvents = Object.entries(parts)
  .flatMap(([id, p]) => p.history.map((h) => ({ ...h, partId: id, partName: p.name })))
  .sort((a, b) => a.year - b.year);
