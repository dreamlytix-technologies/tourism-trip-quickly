export type Place = { name: string; code: string; lat: number; lng: number; aliases: string[] };

// name | code | lat | lng | other spellings (old site text and common searches)
// Codes are the nearest airport's where one exists, otherwise a short form.
const ROWS = `
Kolkata|CCU|22.57|88.36|calcutta
Sealdah|SDA|22.57|88.37|
Darjeeling|DJL|27.04|88.26|
Tiger Hill|TGR|26.99|88.28|
Mirik|MRK|26.89|88.18|
New Jalpaiguri|NJP|26.68|88.44|njp,siliguri
Lataguri|LTG|26.71|88.77|
Gorumara|GRM|26.75|88.80|garumara (jungle safari),garumara,dooars
Lamahatta|LMH|27.04|88.34|
Tinchuley|TNC|27.05|88.36|
Gumbadara|GMB|27.06|88.38|gambabara
Sittong|STG|26.93|88.36|
Namthing Pokhri Lake|NPL|26.92|88.38|nangthang pokhri lake
Gangtok|GTK|27.33|88.61|sikkim
Tsomgo Lake|TSL|27.37|88.76|changu lake
Baba Mandir|BBM|27.36|88.82|
Pelling|PEL|27.30|88.24|
Ravangla|RAV|27.31|88.36|
Namchi Char Dham|NMC|27.15|88.35|namchi chardham
Sonakhali|SNK|22.21|88.71|
Sajnekhali|SJN|22.12|88.83|sajnnekhali,sundarbans,sundorbon,sundarban
Jharkhali|JHK|22.02|88.68|
Guwahati|GAU|26.14|91.74|assam
Kamakhya Temple|KAM|26.17|91.71|
Shillong|SHL|25.57|91.88|meghalaya
Cherrapunji|CHP|25.28|91.73|sohra
Kaziranga|KZR|26.58|93.17|
Bhalukpong|BLK|27.01|92.65|
Tipi|TIP|27.03|92.60|
Dirang|DRG|27.36|92.24|
Tawang|TWG|27.59|91.87|arunachal
Madhuri Lake|MDL|27.75|91.94|
Bomdila|BMD|27.26|92.42|
Port Blair|IXZ|11.62|92.73|vsi airport,sri vijaya puram,andaman
Ross Island|RSS|11.68|92.76|
Coral Island (Andaman)|NBI|11.58|92.60|
Havelock Island|HVL|12.00|93.00|havelock,swaraj dweep
Radhanagar Beach|RDB|11.98|92.95|
Neil Island|NEI|11.83|93.05|shaheed dweep
Laxmanpur Beach|LXB|11.85|93.02|laxmanpur
Chidiya Tapu|CDT|11.50|92.71|chitiya tapu
Goa|GOI|15.49|73.83|goa airpor,goa airport,panaji
North Goa|NGA|15.55|73.76|
South Goa|SGA|15.25|73.95|
Dudhsagar Falls|DDS|15.31|74.31|
Palolem Beach|PLM|15.01|74.02|
Butterfly Beach|BTF|15.02|74.00|
Mumbai|BOM|19.08|72.88|bombay
Juhu Beach|JUH|19.10|72.83|
Taj Hotel|TAJ|18.92|72.83|
Jammu|IXJ|32.73|74.86|
Katra|KTR|32.99|74.93|
Vaishno Devi|VSD|33.03|74.95|vaishnodevi
Srinagar|SXR|34.08|74.80|kashmir
Dal Lake|DAL|34.11|74.87|
Gulmarg|GMG|34.05|74.38|
Sonamarg|SMG|34.30|75.29|sonmarg
Pahalgam|PHG|34.01|75.32|
Aru Valley|ARU|34.09|75.26|
Kargil|KGL|34.56|76.13|
Leh|IXL|34.15|77.58|ladakh
Nubra Valley|NUB|34.68|77.57|nubra
Pangong Lake|PNG|33.76|78.66|pangong
Tso Moriri|TSM|32.90|78.31|tsomoriri
Jispa|JSP|32.63|77.18|
Amritsar|ATQ|31.63|74.87|
Chandigarh|IXC|30.73|76.78|
Ambala|UMB|30.38|76.78|
Kalka|KLK|30.84|76.94|
Shimla|SLV|31.10|77.17|shimla station,simla
Kufri|KUF|31.10|77.27|kurfi
Kullu|KUU|31.96|77.11|
Manali|MNL|32.24|77.19|himachal
Solang Valley|SLG|32.32|77.16|
Rohtang Pass|RTG|32.37|77.25|rothang pass,rothang pass*
Atal Tunnel|ATN|32.36|77.13|atal bihari terminal
Manikaran|MNK|32.03|77.35|
Kasol|KSL|32.01|77.31|
Sarahan|SRH|31.51|77.79|
Sangla|SGL|31.42|78.26|
Chitkul|CTK|31.35|78.44|
Kalpa|KLP|31.54|78.26|
Tabo|TBO|32.09|78.38|
Kaza|KAZ|32.23|78.07|spiti
Haridwar|HDW|29.95|78.16|
Rishikesh|RKH|30.09|78.27|
Dehradun|DED|30.32|78.03|
Mussoorie|MSR|30.46|78.07|
Guptkashi|GPK|30.52|79.08|
Gaurikund|GKD|30.65|79.03|
Kedarnath|KDN|30.73|79.07|
Delhi|DEL|28.61|77.21|new delhi
India Gate|IGT|28.61|77.23|
Agra|AGR|27.18|78.01|
Taj Mahal|TJM|27.17|78.04|
Mathura|MTJ|27.49|77.67|
Vrindavan|VRN|27.58|77.70|vrindaban
Varanasi|VNS|25.32|82.99|kashi,banaras,benares
Kashi Vishwanath|KVT|25.31|83.01|
Ayodhya|AYJ|26.80|82.20|
Ram Mandir|RMT|26.80|82.19|
Jaipur|JAI|26.91|75.79|rajasthan
Pushkar|PSK|26.49|74.55|
Pushkar & Ajmer|AJM|26.45|74.64|puskar ajmir,ajmer
Udaipur|UDR|24.59|73.71|
Mount Abu|ABU|24.59|72.71|maunt abu
Jaisalmer|JSA|26.92|70.91|
Jodhpur|JDH|26.24|73.02|
Kochi|COK|9.97|76.28|cochin,kerala
Ernakulam|ERS|9.98|76.29|
Munnar|MUN|10.09|77.06|
Thekkady|TKD|9.60|77.17|
Alleppey|ALP|9.50|76.34|alappuzha
Kovalam|KVL|8.40|76.98|
Thiruvananthapuram|TRV|8.52|76.94|trivandrum
Kanyakumari|CAP|8.09|77.54|kanniyakumari
Rameswaram|RMM|9.29|79.31|
Madurai|IXM|9.93|78.12|
Mettupalayam|MTP|11.30|76.94|
Ooty|UAM|11.41|76.69|udhagamandalam
Mysuru|MYQ|12.30|76.64|mysore
Coimbatore|CJB|11.02|76.96|
Tirupati|TIR|13.63|79.42|
Padmavati Temple|PDT|13.61|79.45|
Venkateswara Balaji Temple|TML|13.68|79.35|vyankateshwar balaji,tirumala
Visakhapatnam|VTZ|17.69|83.22|vishakhapatnam,vizag
Araku Valley|ARK|18.33|82.87|
Yarada Beach|YRD|17.66|83.27|
Submarine Museum|SBM|17.72|83.33|
Kathmandu|KTM|27.72|85.32|nepal
Pokhara|PKR|28.21|83.99|
Chitwan|BHR|27.58|84.50|
Colombo|CMB|6.93|79.86|sri lanka
Sigiriya|SGY|7.96|80.76|
Kandy|KDY|7.29|80.63|
Nuwara Eliya|NUE|6.95|80.79|
Bentota|BNT|6.42|80.00|
Malé|MLE|4.18|73.51|maldives,male
Dubai|DXB|25.20|55.27|uae
Beach House|BHS|25.13|55.19|
Dhow Cruise, Dubai Marina|DHW|25.08|55.14|dhow cruise marina dinner
Dubai Creek|DCK|25.25|55.33|
Burj Khalifa|BKH|25.197|55.274|
Baku|GYD|40.41|49.87|azerbaijan
Gabala|GBB|40.98|47.85|
Nohur Lake|NHR|40.92|47.87|nohur
Bangkok|BKK|13.76|100.50|bankok,thailand
Pattaya|UTP|12.93|100.88|
Coral Island|KLN|12.92|100.78|koh larn
Phuket|HKT|7.88|98.39|
Phi Phi Island|PPI|7.74|98.77|
Krabi|KBV|8.09|98.91|
Chicken Island|CKN|7.96|98.80|
Langkawi|LGK|6.35|99.80|malaysia
Kuala Lumpur|KUL|3.14|101.69|kuala lampur
Batu Caves|BTC|3.24|101.68|
Singapore|SIN|1.35|103.82|
Universal Studios|USS|1.25|103.82|
Ngurah Rai|DPS|-8.75|115.17|bali
South Bali|SBL|-8.80|115.18|
Nusa Penida Island|NSP|-8.73|115.54|
Ulun Danu Beratan|UDB|-8.28|115.17|
Kuta|KUT|-8.72|115.17|
Hanoi|HAN|21.03|105.85|vietnam
Halong Bay|VDO|20.91|107.18|halong bay cruise
Da Nang|DAD|16.05|108.20|
Golden Bridge|GBR|15.99|107.99|
Paris|PAR|48.86|2.35|europe,france
Amsterdam|AMS|52.37|4.90|
Frankfurt|FRA|50.11|8.68|
Lucerne|LUZ|47.05|8.31|switzerland
Mount Titlis|TIT|46.77|8.44|titlis
Jungfrau|JFR|46.54|7.96|
`;

export const PLACES: Place[] = ROWS.trim().split("\n").map((row) => {
  const [name, code, lat, lng, aliases] = row.split("|") as [string, string, string, string, string];
  return { name, code, lat: Number(lat), lng: Number(lng), aliases: aliases ? aliases.split(",") : [] };
});

const index = new Map<string, Place>();
for (const p of PLACES) {
  for (const key of [p.name, ...p.aliases]) index.set(key.toLowerCase(), p);
}

export function findPlace(name: string): Place | null {
  return index.get(name.trim().replace(/\s+/g, " ").toLowerCase()) ?? null;
}
