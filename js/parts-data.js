// Single source of truth for part history.
// Used by both the 3D explorer (per-part panel) and the timeline page.
// Starter content: replace or expand as needed.
export const parts = {
  cpu: {
    name: "CPU",
    summary: "The processor that executes program instructions.",
    history: [
      { year: 1971, title: "Intel 4004", text: "First commercially available single-chip microprocessor; 4-bit, 740 kHz." },
      { year: 1978, title: "Intel 8086", text: "16-bit chip that started the x86 architecture still used today." },
      { year: 1993, title: "Intel Pentium", text: "Superscalar design that could execute two instructions per clock." },
      { year: 2005, title: "Dual-core desktop CPUs", text: "AMD Athlon 64 X2 and Intel Pentium D bring multi-core to home PCs." },
      { year: 2017, title: "AMD Ryzen", text: "Zen architecture pushes 8-core CPUs into the mainstream." },
    ],
  },
  gpu: {
    name: "Graphics Card",
    summary: "Renders images, video and 3D graphics.",
    history: [
      { year: 1981, title: "IBM MDA & CGA", text: "The original IBM PC display adapters: text-only MDA and 4-color CGA." },
      { year: 1996, title: "3dfx Voodoo", text: "Dedicated 3D accelerator that defined early PC 3D gaming." },
      { year: 1999, title: "NVIDIA GeForce 256", text: "Marketed as the first 'GPU', with hardware transform and lighting." },
      { year: 2006, title: "GeForce 8800 GTX", text: "Unified shader architecture; CUDA opens GPUs to general computing." },
      { year: 2018, title: "NVIDIA RTX 20 series", text: "Dedicated hardware for real-time ray tracing reaches consumers." },
    ],
  },
  ram: {
    name: "Memory (RAM)",
    summary: "Fast, temporary storage for data the CPU is actively using.",
    history: [
      { year: 1970, title: "Intel 1103", text: "First commercially available DRAM chip, 1 kilobit." },
      { year: 1993, title: "SDRAM", text: "Memory synchronized to the system clock for higher throughput." },
      { year: 2000, title: "DDR SDRAM", text: "Transfers data on both clock edges, doubling bandwidth." },
      { year: 2014, title: "DDR4", text: "Lower voltage and higher density for desktop platforms." },
      { year: 2021, title: "DDR5", text: "On-module power management and two sub-channels per DIMM." },
    ],
  },
  storage: {
    name: "Storage",
    summary: "Long-term storage for the OS, programs and files.",
    history: [
      { year: 1956, title: "IBM 350 RAMAC", text: "First hard disk drive: about 3.75 MB on fifty 24-inch platters." },
      { year: 1980, title: "Seagate ST-506", text: "5 MB, 5.25-inch drive that brought hard disks to microcomputers." },
      { year: 1991, title: "First flash SSD", text: "SunDisk ships a 20 MB flash-based solid-state drive." },
      { year: 2011, title: "NVMe specification", text: "Protocol built for flash over PCIe, replacing SATA-era limits." },
    ],
  },
  motherboard: {
    name: "Motherboard",
    summary: "The main circuit board that connects every component.",
    history: [
      { year: 1981, title: "IBM PC 5150 planar", text: "The board whose layout defined the 'IBM compatible' PC." },
      { year: 1995, title: "ATX form factor", text: "Intel's ATX standard; still the basis for most desktop boards." },
      { year: 2003, title: "PCI Express", text: "Serial point-to-point expansion bus that replaced PCI and AGP." },
    ],
  },
  psu: {
    name: "Power Supply",
    summary: "Converts wall power into the voltages the components need.",
    history: [
      { year: 1981, title: "IBM PC power supply", text: "The original PC shipped with a 63.5 W supply." },
      { year: 1995, title: "ATX power supply", text: "Soft power control lets the OS switch the machine off." },
      { year: 2004, title: "80 PLUS program", text: "Efficiency certification that pushed PSUs past 80% efficiency." },
    ],
  },
};

// Flattened, year-sorted list for the timeline.
export const allEvents = Object.entries(parts)
  .flatMap(([id, p]) => p.history.map((h) => ({ ...h, partId: id, partName: p.name })))
  .sort((a, b) => a.year - b.year);
