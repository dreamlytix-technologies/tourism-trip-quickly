// Facts published on tripquickly.in in December 2026.
type Kind = "head" | "corporate" | "branch" | "international";
export const branches: { name: string; kind: Kind; address: string; phones: { number: string; contact?: string }[] }[] = [
  { name: "Dumdum", kind: "head", address: "Ward 15, Harokali Colony, Dumdum, Kolkata 700074", phones: [{ number: "919547142736", contact: "Mr. Gour" }, { number: "918116186261", contact: "Mr. Suresh" }] },
  { name: "Raghunathganj", kind: "corporate", address: "Indirapally, Raghunathganj, Murshidabad 742225", phones: [{ number: "918967401433", contact: "Mr. Sanu" }, { number: "919547142736", contact: "Mr. Gour" }] },
  { name: "Berhampore", kind: "branch", address: "Kadbeltala, Panchanantola, near the Bajaj and Tata showroom, 742102", phones: [{ number: "918116186261" }] },
  { name: "Howrah", kind: "branch", address: "19/6 Laxmi Narayan Chakraborty Lane, Howrah 711101", phones: [{ number: "918017189237" }] },
  { name: "Barasat", kind: "branch", address: "Chapadali More, near Pather Sathi petrol pump, Kolkata 700124", phones: [{ number: "919674063448" }] },
  { name: "Behala", kind: "branch", address: "43/13 Siddhinath Chatterjee Road, near Manton bus stop, Behala 700034", phones: [{ number: "919830721818" }] },
  { name: "Basirhat", kind: "branch", address: "Basirhat Chowmatha, R.N. Road, Basirhat", phones: [{ number: "918373058627" }] },
  { name: "Ranaghat", kind: "branch", address: "Near Malancha School, Ranaghat, Nadia 741201", phones: [{ number: "919547142736" }] },
  { name: "Asansol", kind: "branch", address: "Barafkal More, S.B. Gorai Road, opposite More supermarket, Asansol 713301", phones: [{ number: "919547142736" }, { number: "919382079705" }] },
  { name: "Rampurhat", kind: "branch", address: "M.N.K. Road, Bharsala Para, Rampurhat, Birbhum 731224", phones: [{ number: "919474025173" }] },
  { name: "Kulti", kind: "branch", address: "Kulti Thana More, Kulti, Paschim Bardhaman 713343", phones: [{ number: "918906672704" }] },
  { name: "Rajshahi, Bangladesh", kind: "international", address: "Rozi Super Market (1st floor), Station Bazar, Natore, Rajshahi, Bangladesh", phones: [{ number: "8801911694826" }] },
];

// Customers' own words from the old site, unchanged.
export const testimonials = [
  "Amr oh khub valo lga6e rahul ar management. R apnadr ture ta oh khub valo 6ilo. Enjoy hya6e, Ase kori abr apnadr stha joint hya abr kothou ghurte parbo.",
  "Satti goa tour excellent hoyeche, bises kore Rahul jevabe puro tour conduct korlo ta asadharon Food, hotel travel ,khub valo. Sobar sathe mise family er moto mone holo, sobai ke khub miss korchi. Trip quickly sathe porer tour e Simla jete chai.",
  "Rahul er management r bapi dar bari moton ranna amder ei trip ta jst fatafati. Amder nxt trip a ei 2jon kei chai karon r sb kichu nea amder akta new family hoye gelo nxt trip amra sbi aksathe jete chai khbb taratari.",
];
