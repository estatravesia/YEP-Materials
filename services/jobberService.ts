
import { Job, Material } from '../types';

/**
 * MOCK JOBBER SERVICE
 * Simulates pulling visits and line items from Jobber.
 * Refined to ensure consistent data for crew 'Manuel'.
 */
export const fetchJobberData = async (date: string): Promise<Job[]> => {
  // Shorter latency for smoother multi-day syncs
  await new Promise(resolve => setTimeout(resolve, 300));

  const [year, month, day] = date.split('-').map(Number);
  const dateObj = new Date(year, month - 1, day);
  const dayOfWeek = dateObj.getDay();

  // Jobber usually doesn't have scheduled visits on Sundays
  if (dayOfWeek === 0) return [];

  const jobPool = [
    {
      title: "Roof Replacement - #7721",
      address: "1024 Silver Creek, Austin TX",
      description: "Full tear off and replacement. Install new synthetic underlayment and architectural shingles.",
      type: "Roofing",
      labor: "$4,200.00",
      sales: "John Carter",
      materials: [
        { name: "GAF Timberline HDZ Shingles", quantity: 65, vendor: "ABC Supply" },
        { name: "Roofing Nails (1-1/4\")", quantity: 4, vendor: "Home Depot" },
        { name: "Synthetic Underlayment (Roll)", quantity: 5, vendor: "ABC Supply" }
      ]
    },
    {
      title: "Seamless Gutter Install - #7725",
      address: "550 West 2nd St, Austin TX",
      description: "Install 6 inch K-style seamless gutters. Color match to existing trim.",
      type: "Gutters",
      labor: "$950.00",
      sales: "Sarah Jenkins",
      materials: [
        { name: "Gutter Coil (Aluminum)", quantity: 1, vendor: "Beacon Roofing" },
        { name: "Downspout Extensions", quantity: 6, vendor: "Home Depot" },
        { name: "Hidden Hangers (Box)", quantity: 2, vendor: "Beacon Roofing" }
      ]
    },
    {
      title: "Siding Repair - #7730",
      address: "8912 North Loop, Austin TX",
      description: "Repair damaged HardiePlank siding on the south elevation due to storm damage.",
      type: "Siding",
      labor: "$1,100.00",
      sales: "John Carter",
      materials: [
        { name: "HardiePlank Lap Siding", quantity: 12, vendor: "Lowe's" },
        { name: "ColorPlus Touch-up Kit", quantity: 1, vendor: "Lowe's" }
      ]
    }
  ];

  const jobsToReturn = [];
  
  // Logic: Always return at least 1-2 jobs for Manuel on any weekday (Mon-Fri)
  if (dayOfWeek >= 1 && dayOfWeek <= 5) {
    const primaryIndex = day % jobPool.length;
    jobsToReturn.push(jobPool[primaryIndex]);
    
    // Add a second job on Tuesdays and Thursdays for variety
    if (dayOfWeek === 2 || dayOfWeek === 4) {
      const secondaryIndex = (day + 1) % jobPool.length;
      jobsToReturn.push(jobPool[secondaryIndex]);
    }
  }

  return jobsToReturn.map((mock, idx) => ({
    id: `jobber-${date}-${idx}`,
    name: mock.title,
    address: mock.address,
    date: date,
    jobDescription: mock.description,
    jobType: mock.type,
    labor: mock.labor,
    salesman: mock.sales,
    materials: mock.materials.map(m => ({
      id: Math.random().toString(36).substr(2, 9),
      name: m.name,
      expectedQuantity: m.quantity,
      vendor: m.vendor,
      status: 'pending' as const
    })),
    isVerified: false,
    materialsVerified: false,
    descriptionPhotoUrls: [],
    assignedTo: 'manual-1' // Explicitly assigned to Manuel's account
  }));
};
