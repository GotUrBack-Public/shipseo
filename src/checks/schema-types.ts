// Generated from the schema.org vocabulary (release 29.4, schemaorg-current-https.jsonld): every subtype of each root.
// Regenerate when schema.org adds types; a name test such as /Business$/ misses Plumber, Bakery and ProfessionalService.

/** LocalBusiness and every subtype (Plumber, Bakery, CafeOrCoffeeShop, ProfessionalService, ...). */
export const LOCAL_BUSINESS_TYPES: ReadonlySet<string> = new Set([
  "AccountingService", "AdultEntertainment", "AmusementPark", "AnimalShelter", "ArchiveOrganization", "ArtGallery",
  "Attorney", "AutoBodyShop", "AutoDealer", "AutoPartsStore", "AutoRental", "AutoRepair", "AutoWash",
  "AutomatedTeller", "AutomotiveBusiness", "Bakery", "BankOrCreditUnion", "BarOrPub", "BeautySalon",
  "BedAndBreakfast", "BikeStore", "BookStore", "BowlingAlley", "Brewery", "CafeOrCoffeeShop", "Campground", "Casino",
  "ChildCare", "ClothingStore", "ComedyClub", "ComputerStore", "ConvenienceStore", "CovidTestingFacility", "DaySpa",
  "Dentist", "DepartmentStore", "Distillery", "DryCleaningOrLaundry", "Electrician", "ElectronicsStore",
  "EmergencyService", "EmploymentAgency", "EntertainmentBusiness", "ExerciseGym", "FastFoodRestaurant",
  "FinancialService", "FireStation", "Florist", "FoodEstablishment", "FurnitureStore", "GardenStore", "GasStation",
  "GeneralContractor", "GolfCourse", "GovernmentOffice", "GroceryStore", "HVACBusiness", "HairSalon",
  "HardwareStore", "HealthAndBeautyBusiness", "HealthClub", "HobbyShop", "HomeAndConstructionBusiness",
  "HomeGoodsStore", "Hospital", "Hostel", "Hotel", "HousePainter", "IceCreamShop", "IndividualPhysician",
  "InsuranceAgency", "InternetCafe", "JewelryStore", "LegalService", "Library", "LiquorStore", "LocalBusiness",
  "Locksmith", "LodgingBusiness", "MedicalBusiness", "MedicalClinic", "MensClothingStore", "MobilePhoneStore",
  "Motel", "MotorcycleDealer", "MotorcycleRepair", "MovieRentalStore", "MovieTheater", "MovingCompany", "MusicStore",
  "NailSalon", "NightClub", "Notary", "OfficeEquipmentStore", "Optician", "OutletStore", "PawnShop", "PetStore",
  "Pharmacy", "Physician", "PhysiciansOffice", "Plumber", "PoliceStation", "PostOffice", "ProfessionalService",
  "PublicSwimmingPool", "RadioStation", "RealEstateAgent", "RecyclingCenter", "Resort", "Restaurant",
  "RoofingContractor", "SelfStorage", "ShoeStore", "ShoppingCenter", "SkiResort", "SportingGoodsStore",
  "SportsActivityLocation", "SportsClub", "StadiumOrArena", "Store", "TattooParlor", "TelevisionStation",
  "TennisComplex", "TireShop", "TouristInformationCenter", "ToyStore", "TravelAgency", "VacationRental",
  "WholesaleStore", "Winery",
]);

/** Organization and every subtype that is not a LocalBusiness (Corporation, NGO, SportsTeam, ...). */
export const ORGANIZATION_TYPES: ReadonlySet<string> = new Set([
  "Airline", "CollegeOrUniversity", "Consortium", "Cooperative", "Corporation", "DanceGroup", "DiagnosticLab",
  "EducationalOrganization", "ElementarySchool", "FundingAgency", "FundingScheme", "GovernmentOrganization",
  "HighSchool", "LibrarySystem", "MedicalOrganization", "MiddleSchool", "MusicGroup", "NGO", "NewsMediaOrganization",
  "OnlineBusiness", "OnlineMarketplace", "OnlineStore", "Organization", "PerformingGroup", "PoliticalParty",
  "Preschool", "Project", "ResearchOrganization", "ResearchProject", "School", "SearchRescueOrganization",
  "SportsOrganization", "SportsTeam", "TheaterGroup", "VeterinaryCare", "WorkersUnion",
]);

/** Service and every subtype that is not also a LocalBusiness. ProfessionalService and LegalService are places, not offers. */
export const SERVICE_TYPES: ReadonlySet<string> = new Set([
  "BankAccount", "BroadcastService", "BrokerageAccount", "CableOrSatelliteService", "CreditCard",
  "CurrencyConversionService", "DepositAccount", "FinancialProduct", "FoodService", "GovernmentService",
  "InvestmentFund", "InvestmentOrDeposit", "LoanOrCredit", "MortgageLoan", "PaymentCard", "PaymentService",
  "RadioBroadcastService", "Service", "Taxi", "TaxiService", "WebAPI",
]);
