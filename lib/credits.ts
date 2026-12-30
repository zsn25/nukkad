import { kindOf } from "./intent.ts";

/** Who took each photo. The licences ask for this to be shown. All were cropped and made smaller. */
export const CREDITS = [
  { photo: "Charminar by day", by: "PRINCE PRASAD", license: "CC BY-SA 4.0", page: "https://commons.wikimedia.org/wiki/File:CHARMINAR,HYDERABAD1.jpg" },
  { photo: "Mumbai at dusk", by: "Udaykumar PR", license: "CC BY 3.0", page: "https://commons.wikimedia.org/wiki/File:Lohar_Chawl,_Kalbadevi,_Mumbai,_Maharashtra,_India_-_panoramio.jpg" },
  { photo: "Charminar at night", by: "Santoshvelamala1996", license: "CC BY-SA 4.0", page: "https://commons.wikimedia.org/wiki/File:Charminar_Ramzan_Nights.jpg" },
  { photo: "Medicine", by: "Paul Hamilton", license: "CC BY-SA 2.0", page: "https://commons.wikimedia.org/wiki/File:Bull_@_James_Chemist_Shop_(5278741534).jpg" },
  { photo: "Cash", by: "Gewild", license: "CC0", page: "https://commons.wikimedia.org/wiki/File:ATM-Croatia-2024.jpg" },
  { photo: "Food", by: "Paridh", license: "CC BY-SA 4.0", page: "https://commons.wikimedia.org/wiki/File:Indian_Thali.jpg" },
  { photo: "Coffee", by: "Nizil Shah", license: "CC BY-SA 4.0", page: "https://commons.wikimedia.org/wiki/File:South_Indian_Filter_Kaapi_aka_Coffee_01.jpg" },
  { photo: "Groceries", by: "Timothy A. Gonsalves", license: "CC BY-SA 4.0", page: "https://commons.wikimedia.org/wiki/File:Potato_Bean_Tomato_Veg_Stall_Ooty_Market_Nilgiris_Aug25_A7CR_07103.jpg" },
  { photo: "Petrol", by: "Vinayaraj", license: "CC BY-SA 4.0", page: "https://commons.wikimedia.org/wiki/File:A_petrol_pump_at_night_near_Nandikkara_ksrtmun2k24.jpg" },
  { photo: "Hospital", by: "Ncsi24", license: "CC BY-SA 4.0", page: "https://commons.wikimedia.org/wiki/File:Instal%C2%B7lacions_de_l%27Hospital_de_Sant_Joan_Desp%C3%AD.jpg" },
  { photo: "Dentist", by: "Roseneath Dental Care", license: "CC BY-SA 4.0", page: "https://commons.wikimedia.org/wiki/File:1._Dental_surgery.jpg" },
  { photo: "Phone fix", by: "Donald Trung Quoc Don", license: "CC BY-SA 4.0", page: "https://commons.wikimedia.org/wiki/File:Euro_Mobile_VOF_GSM_Reparatie,_Amsterdam-Zuidoost_(2021)_02.jpg" },
  { photo: "Haircut", by: "Vaikoovery", license: "CC BY 3.0", page: "https://commons.wikimedia.org/wiki/File:A_Barber_Shop_in_Koovery.jpg" },
  { photo: "Mechanic", by: "PattayaPatrol", license: "CC BY-SA 4.0", page: "https://commons.wikimedia.org/wiki/File:DFC_4703_A_mechanic_works_on_a_motorcycle_engine_on_the_workshop_floor_focused_on_repairing_the_bike_amid_tools_and_parts.jpg" },
  { photo: "Hotel", by: "Humsko", license: "CC BY-SA 4.0", page: "https://commons.wikimedia.org/wiki/File:1._Travunija.jpg" },
  { photo: "Hospital 2", by: "Cybularny", license: "CC0", page: "https://commons.wikimedia.org/wiki/File:2026_Warszawa_Szpital_MSWiA,_2.jpg" },
  { photo: "Hospital 3", by: "Famartin", license: "CC BY-SA 4.0", page: "https://commons.wikimedia.org/wiki/File:2023-01-28_20_31_04_A_corridor_within_the_labor_recovery_ward_at_Capital_Health_Medical_Center_-_Hopewell_in_Hopewell_Township,_Mercer_County,_New_Jersey.jpg" },
  { photo: "Dentist 2", by: "Harrison Keely", license: "CC BY 4.0", page: "https://commons.wikimedia.org/wiki/File:A_dental_chair_in_a_dentist_clinic_in_North_Carolina,_United_States.jpg" },
  { photo: "Dentist 3", by: "Challiyan", license: "CC BY-SA 4.0", page: "https://commons.wikimedia.org/wiki/File:A_dentists_office_in_Dubai.jpg" },
  { photo: "Dentist 4", by: "Rakoon", license: "CC0", page: "https://commons.wikimedia.org/wiki/File:20180101-123256-dental-clinic-ramat-gan-israel-2018.jpg" },
  { photo: "Food 2", by: "Miansari66", license: "CC0", page: "https://commons.wikimedia.org/wiki/File:Achari_Biryani.JPG" },
  { photo: "Food 3", by: "Miansari66", license: "CC0", page: "https://commons.wikimedia.org/wiki/File:Arabian_Camel_Meat_Biryani.JPG" },
  { photo: "Food 4", by: "Devika", license: "CC BY-SA 2.0", page: "https://commons.wikimedia.org/wiki/File:Aate_ka_dosa.jpg" },
  { photo: "Food 5", by: "Laura Blankenship", license: "CC BY-SA 2.0", page: "https://commons.wikimedia.org/wiki/File:%22A%22_Lodi_Garden_restaurant,_New_Delhi_India_2012.jpg" },
  { photo: "Medicine 1", by: "Wilfredo Rodríguez (Wilfredor)", license: "CC0", page: "https://commons.wikimedia.org/wiki/File:Generic_medicines_with_the_yellow_G_stripe_on_pharmacy_shelves,_S%C3%A3o_Paulo.jpg" },
  { photo: "Medicine 2", by: "Tarasna0922", license: "CC BY-SA 4.0", page: "https://commons.wikimedia.org/wiki/File:Blister_of_tablets.jpg" },
  { photo: "Medicine 3", by: "Shwangtianyuan", license: "CC BY-SA 4.0", page: "https://commons.wikimedia.org/wiki/File:Empty_shelf_for_cold_relieve_drugs_in_a_pharmacy_in_Suzhou-20221207.jpg" },
  { photo: "Medicine 4", by: "Miyuki Meinaka", license: "CC BY-SA 4.0", page: "https://commons.wikimedia.org/wiki/File:Alinamin_A.jpg" },
  { photo: "Coffee 2", by: "Rohitvalecha", license: "CC BY-SA 4.0", page: "https://commons.wikimedia.org/wiki/File:Filter_Kaapi.jpg" },
  { photo: "Coffee 3", by: "Vipiak", license: "CC BY-SA 4.0", page: "https://commons.wikimedia.org/wiki/File:Filter_Kapi.JPG" },
  { photo: "Coffee 4", by: "Andy Li", license: "CC0", page: "https://commons.wikimedia.org/wiki/File:Chai_Latte_-_T_@_The_Dials_2024-02-26.jpg" },
  { photo: "Groceries 2", by: "Timothy A. Gonsalves", license: "CC BY-SA 4.0", page: "https://commons.wikimedia.org/wiki/File:Fryums_Ooty_Market_Nilgiris_Aug25_A7CR_07125.jpg" },
  { photo: "Groceries 3", by: "Ask27", license: "CC BY-SA 3.0", page: "https://commons.wikimedia.org/wiki/File:Grocery_Shop_in_a_small_Town_in_South_India_(1).JPG" },
  { photo: "Groceries 4", by: "Dahivada", license: "CC BY-SA 3.0 de", page: "https://commons.wikimedia.org/wiki/File:Baby_Brinjal_und_weiteres_Gem%C3%BCse_in_S%C3%BCdindien.jpg" },
  { photo: "Groceries 5", by: "Nicolas Vigier", license: "CC0", page: "https://commons.wikimedia.org/wiki/File:Buying_groceries_in_Mumbai_(1109).jpg" },
  { photo: "Hotel 1", by: "Urbangalaxyasr", license: "CC BY-SA 4.0", page: "https://commons.wikimedia.org/wiki/File:AJ_9717.jpg" },
  { photo: "Hotel 3", by: "Ralf Roletschek", license: "CC BY 3.0", page: "https://commons.wikimedia.org/wiki/File:13-02-27-wiesbaden-nassauer-hof-by-RalfR-031.jpg" },
  { photo: "Hotel 4", by: "GT1976", license: "CC BY-SA 4.0", page: "https://commons.wikimedia.org/wiki/File:2017-07-04_Legoland_Deutschland_G%C3%BCnzburg_(006).jpg" },
  { photo: "Haircut 2", by: "Alf van Beem", license: "CC0", page: "https://commons.wikimedia.org/wiki/File:1960_Friseursalon,_Auto_%26_Uhrenwelt_Schramberg_museum_bild_2.JPG" },
  { photo: "Haircut 3", by: "Christopher John SSF from Stroud, NSW, Australia", license: "CC BY 2.0", page: "https://commons.wikimedia.org/wiki/File:Barbershop_at_Paharganj_(Friar%27s_Balsam_Flickr).jpg" },
  { photo: "Phone fix 1", by: "Triskal", license: "CC BY-SA 4.0", page: "https://commons.wikimedia.org/wiki/File:SHIFT6mq_Repair.jpg" },
  { photo: "Phone fix 2", by: "Yutaka Tsutano", license: "CC BY 2.0", page: "https://commons.wikimedia.org/wiki/File:IPhone_disassembled.jpg" },
  { photo: "Phone fix 3", by: "Dmitry G", license: "CC BY-SA 3.0", page: "https://commons.wikimedia.org/wiki/File:Disassembled_SONY_XPERIA.JPG" },
  { photo: "Mechanic 2", by: "PattayaPatrol", license: "CC BY-SA 4.0", page: "https://commons.wikimedia.org/wiki/File:DFC_3998_A_rugged_motorcycle_parked_in_front_of_a_small_well-used_workshop_filled_with_tools_and_spare_parts.jpg" },
  { photo: "Cash 1", by: "Waitforyuvi", license: "CC BY-SA 4.0", page: "https://commons.wikimedia.org/wiki/File:A_forced_perspective_of_the_Red_Fort_in_Old_Delhi,_India.jpg" },
  { photo: "Cash 2", by: "paolo from tv, preganziol", license: "Public domain", page: "https://commons.wikimedia.org/wiki/File:Paper_money_-_india_-_500_rupie_(50040317686).jpg" },
  { photo: "Petrol 2", by: "Manukrishnan80", license: "CC BY-SA 4.0", page: "https://commons.wikimedia.org/wiki/File:Bharat_Petroleum_Fuel_Filling_Station_Marthandam_(P_P_M_Bros.).jpg" },
  { photo: "Bakery 1", by: "Zeynel Cebeci", license: "CC BY-SA 4.0", page: "https://commons.wikimedia.org/wiki/File:Bread_-_Ekmek.jpg" },
  { photo: "Bakery 2", by: "RudolfSimon", license: "CC BY-SA 3.0", page: "https://commons.wikimedia.org/wiki/File:Laugenbroetchen_und_Laugenbrezel.JPG" },
  { photo: "Bakery 3", by: "Kurt Kaiser", license: "CC0", page: "https://commons.wikimedia.org/wiki/File:Bread_at_a_Massachusetts_bakery.jpg" },
  { photo: "Clothes 1", by: "Biswarup Ganguly", license: "CC BY 3.0", page: "https://commons.wikimedia.org/wiki/File:Customers_Selecting_Tant_Sarees_-_2_Natun_Phulia_-_Nadia_2016-11-12_1865.JPG" },
  { photo: "Clothes 2", by: "Biswarup Ganguly", license: "CC BY 3.0", page: "https://commons.wikimedia.org/wiki/File:Customers_Selecting_Tant_Sarees_-_2_Natun_Phulia_-_Nadia_2016-11-12_1858.JPG" },
  { photo: "Tailor 1", by: "Gurdeepdali", license: "CC BY-SA 4.0", page: "https://commons.wikimedia.org/wiki/File:Bhura_Singh%27s_sewing_machine_02.jpg" },
  { photo: "Tailor 2", by: "Jorge Royan", license: "CC BY-SA 3.0", page: "https://commons.wikimedia.org/wiki/File:India_-_Varanasi_tailor_-_0619.jpg" },
  { photo: "Hardware 1", by: "United States Department of Agriculture", license: "Public domain", page: "https://commons.wikimedia.org/wiki/File:Newton%27s_Tru-Value_Hardware_Store_in_Cherryvale,_Kansas_3903815884_o.jpg" },
  { photo: "Hardware 2", by: "Pittigrilli", license: "CC0", page: "https://commons.wikimedia.org/wiki/File:Medium-sized_bench_vise_(engineer%27s_vise,_metalworking_vise)_on_display_in_hardware_store,_without_lever.jpg" },
  { photo: "Books 1", by: "Gazal world", license: "CC BY-SA 4.0", page: "https://commons.wikimedia.org/wiki/File:Granthagaar_at_Gujarati_Sahitya_Parishad_Ahmedabad.jpg" },
  { photo: "Laundry 1", by: "Fitrah 9131", license: "CC BY-SA 3.0", page: "https://commons.wikimedia.org/wiki/File:A_collection_of_washing_machines_in_a_laundry_shop.jpg" },
  { photo: "Laundry 2", by: "Naha Mama Pavilionz", license: "CC0", page: "https://commons.wikimedia.org/wiki/File:JP_%E6%97%A5%E6%9C%AC_Japan_%E6%B2%96%E7%B9%A9_OKINAWA_%E9%82%A3%E9%9C%B8_Naha_%E4%B9%9D%E5%B7%9E%E9%85%92%E5%BA%97_Kyushu_Hotel_Blossom_Naha_%E8%87%AA%E5%8A%A9%E6%B4%97%E8%A1%A3%E6%88%BF_Self_service_DIY_laundry_washing_machines_January_2025_R12S_01.jpg" },
  { photo: "Laundry 3", by: "Petar Milošević", license: "CC BY-SA 4.0", page: "https://commons.wikimedia.org/wiki/File:Drum_of_a_washing_machine_(Bosch_Maxx_WFO_2440).jpg" },
  { photo: "Gym 1", by: "Sterling", license: "CC BY 3.0", page: "https://commons.wikimedia.org/wiki/File:Gym_Dumbbells_For_Working_Out_(193383405).jpeg" },
  { photo: "Gym 2", by: "Alvinategyeka", license: "CC BY-SA 4.0", page: "https://commons.wikimedia.org/wiki/File:Barbell_and_Dumbbells_in_a_local_health_club.jpg" },
  { photo: "Repairs 1", by: "Tomwsulcer", license: "CC0", page: "https://commons.wikimedia.org/wiki/File:Plumber_uses_two_wrenches_to_tighten_a_fitting.jpg" },
];

/** How many example photos we have for each kind of place, in public/photos/kinds (hospital-1.webp and so on). */
const EXAMPLES: Record<string, number> = { hospital: 3, dentist: 4, restaurant: 5, pharmacy: 4, cafe: 4, grocery: 5, hotel: 4, salon: 3, phone: 3, car: 2, atm: 2, fuel: 2, bakery: 3, clothes: 2, tailor: 2, hardware: 2, books: 1, laundry: 3, gym: 2, repair: 1 };

/** A photo of the same kind of place. Neighbours in the list get different ones. */
export function examplePhoto(type: string, number: number): string | null {
  const kind = kindOf(type);
  const same = kind === "doctor" ? "hospital" : kind;
  const count = same ? (EXAMPLES[same] ?? 0) : 0;
  return count ? `/photos/kinds/${same}-${((number - 1) % count) + 1}.webp` : null;
}
