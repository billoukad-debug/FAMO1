import { db } from "@workspace/db";
import {
  usersTable,
  customersTable,
  addressesTable,
  customerContactsTable,
  productsTable,
} from "@workspace/db";
import { sql } from "drizzle-orm";

async function reset() {
  await db.execute(
    sql`TRUNCATE TABLE invoice_items, invoices, order_status_history, order_items, orders, delivery_runs, customer_contacts, addresses, customers, products, users RESTART IDENTITY CASCADE`,
  );
}

async function seed() {
  console.log("Seeding sample wholesaler data...");
  await reset();

  const [staff] = await db
    .insert(usersTable)
    .values([
      { name: "Sofie Janssens", email: "sofie@oceanops.be", role: "admin" },
      { name: "Pieter Van Damme", email: "pieter@oceanops.be", role: "staff" },
    ])
    .returning();

  console.log(`  users: created (admin = ${staff?.email})`);

  const customers = await db
    .insert(customersTable)
    .values([
      {
        companyName: "Brasserie De Schelde",
        vatNumber: "BE0888.123.456",
        email: "inkoop@brasseriedeschelde.be",
        phone: "+32 3 233 11 22",
        preferredLanguage: "nl",
        paymentTerms: "30 dagen netto",
        defaultDeliveryDays: ["tue", "thu", "sat"],
        active: true,
      },
      {
        companyName: "Restaurant L'Étoile de Mer",
        vatNumber: "BE0654.987.321",
        email: "achats@etoiledemer.be",
        phone: "+32 2 511 44 55",
        preferredLanguage: "fr",
        paymentTerms: "Paiement à 14 jours",
        defaultDeliveryDays: ["mon", "wed", "fri"],
        active: true,
      },
      {
        companyName: "Antwerp Fish Market BV",
        vatNumber: "BE0777.555.111",
        email: "orders@antwerpfishmarket.be",
        phone: "+32 3 290 77 88",
        preferredLanguage: "en",
        paymentTerms: "Net 21 days",
        defaultDeliveryDays: ["mon", "tue", "wed", "thu", "fri", "sat"],
        active: true,
      },
    ])
    .returning();

  for (const c of customers) {
    if (c.companyName === "Brasserie De Schelde") {
      await db.insert(addressesTable).values([
        {
          customerId: c.id,
          kind: "billing",
          line1: "Suikerrui 12",
          postalCode: "2000",
          city: "Antwerpen",
          country: "BE",
          isDefault: true,
        },
        {
          customerId: c.id,
          kind: "delivery",
          label: "Keuken",
          line1: "Suikerrui 12",
          postalCode: "2000",
          city: "Antwerpen",
          country: "BE",
          isDefault: true,
        },
      ]);
      await db.insert(customerContactsTable).values({
        customerId: c.id,
        name: "Marc De Vries",
        role: "Chef",
        email: "marc@brasseriedeschelde.be",
        phone: "+32 475 12 34 56",
        isMain: true,
      });
    } else if (c.companyName === "Restaurant L'Étoile de Mer") {
      await db.insert(addressesTable).values([
        {
          customerId: c.id,
          kind: "billing",
          line1: "Rue Antoine Dansaert 88",
          postalCode: "1000",
          city: "Bruxelles",
          country: "BE",
          isDefault: true,
        },
        {
          customerId: c.id,
          kind: "delivery",
          label: "Cuisine",
          line1: "Rue Antoine Dansaert 88",
          postalCode: "1000",
          city: "Bruxelles",
          country: "BE",
          isDefault: true,
        },
      ]);
      await db.insert(customerContactsTable).values({
        customerId: c.id,
        name: "Camille Lefèvre",
        role: "Chef de cuisine",
        email: "camille@etoiledemer.be",
        phone: "+32 478 99 88 77",
        isMain: true,
      });
    } else {
      await db.insert(addressesTable).values([
        {
          customerId: c.id,
          kind: "billing",
          line1: "Vissersstraat 4",
          postalCode: "2030",
          city: "Antwerpen",
          country: "BE",
          isDefault: true,
        },
        {
          customerId: c.id,
          kind: "delivery",
          label: "Warehouse A",
          line1: "Vissersstraat 4",
          postalCode: "2030",
          city: "Antwerpen",
          country: "BE",
          isDefault: true,
        },
        {
          customerId: c.id,
          kind: "delivery",
          label: "Retail outlet",
          line1: "Meir 23",
          postalCode: "2000",
          city: "Antwerpen",
          country: "BE",
          isDefault: false,
        },
      ]);
      await db.insert(customerContactsTable).values({
        customerId: c.id,
        name: "Jan Peeters",
        role: "Buyer",
        email: "jan@antwerpfishmarket.be",
        phone: "+32 472 33 22 11",
        isMain: true,
      });
    }
  }

  console.log(`  customers: ${customers.length} (with addresses + contacts)`);

  await db.insert(productsTable).values([
    {
      sku: "SEA-001",
      nameNl: "Atlantische zalm (heel)",
      nameFr: "Saumon Atlantique (entier)",
      nameEn: "Atlantic salmon (whole)",
      latinName: "Salmo salar",
      category: "fish",
      unitType: "piece",
      pricePerKg: "14.50",
      standardBoxWeightKg: "4.500",
      origin: "Norway",
      faoArea: "FAO 27",
      certifications: ["ASC"],
      vatRate: "6.00",
    },
    {
      sku: "SEA-002",
      nameNl: "Tongschar (filet)",
      nameFr: "Limande sole (filet)",
      nameEn: "Lemon sole (fillet)",
      latinName: "Microstomus kitt",
      category: "fish",
      unitType: "kg",
      pricePerKg: "28.90",
      origin: "North Sea",
      faoArea: "FAO 27",
      certifications: ["MSC"],
      vatRate: "6.00",
    },
    {
      sku: "SEA-003",
      nameNl: "Kabeljauwfilet",
      nameFr: "Filet de cabillaud",
      nameEn: "Cod fillet",
      latinName: "Gadus morhua",
      category: "fish",
      unitType: "kg",
      pricePerKg: "22.00",
      origin: "Iceland",
      faoArea: "FAO 27",
      certifications: ["MSC"],
      vatRate: "6.00",
    },
    {
      sku: "SEA-004",
      nameNl: "Zeebaars (heel)",
      nameFr: "Bar de ligne (entier)",
      nameEn: "Sea bass (whole)",
      latinName: "Dicentrarchus labrax",
      category: "fish",
      unitType: "piece",
      pricePerKg: "19.80",
      standardBoxWeightKg: "0.450",
      origin: "France",
      faoArea: "FAO 27",
      vatRate: "6.00",
    },
    {
      sku: "SEA-005",
      nameNl: "Tonijn (loin)",
      nameFr: "Thon rouge (longe)",
      nameEn: "Bluefin tuna (loin)",
      latinName: "Thunnus thynnus",
      category: "fish",
      unitType: "kg",
      pricePerKg: "62.00",
      origin: "Spain",
      faoArea: "FAO 37",
      vatRate: "6.00",
    },
    {
      sku: "SHE-001",
      nameNl: "Mosselen (Zeeuwse)",
      nameFr: "Moules de Zélande",
      nameEn: "Zeeland mussels",
      latinName: "Mytilus edulis",
      category: "shellfish",
      unitType: "crate",
      pricePerKg: "5.20",
      standardBoxWeightKg: "10.000",
      origin: "Netherlands",
      faoArea: "FAO 27",
      vatRate: "6.00",
    },
    {
      sku: "SHE-002",
      nameNl: "Oesters Gillardeau N°2",
      nameFr: "Huîtres Gillardeau N°2",
      nameEn: "Gillardeau oysters No. 2",
      latinName: "Crassostrea gigas",
      category: "shellfish",
      unitType: "box",
      pricePerKg: "18.40",
      standardBoxWeightKg: "2.500",
      origin: "France",
      faoArea: "FAO 27",
      vatRate: "6.00",
    },
    {
      sku: "SHE-003",
      nameNl: "Noorse kreeft",
      nameFr: "Langoustines",
      nameEn: "Norway lobster",
      latinName: "Nephrops norvegicus",
      category: "shellfish",
      unitType: "kg",
      pricePerKg: "44.00",
      origin: "Scotland",
      faoArea: "FAO 27",
      vatRate: "6.00",
    },
    {
      sku: "CRU-001",
      nameNl: "Grijze garnalen (gepeld)",
      nameFr: "Crevettes grises (décortiquées)",
      nameEn: "Brown shrimp (peeled)",
      latinName: "Crangon crangon",
      category: "crustacean",
      unitType: "kg",
      pricePerKg: "78.00",
      origin: "Belgium",
      faoArea: "FAO 27",
      vatRate: "6.00",
    },
    {
      sku: "CRU-002",
      nameNl: "King crab poten",
      nameFr: "Pattes de crabe royal",
      nameEn: "King crab legs",
      latinName: "Paralithodes camtschaticus",
      category: "crustacean",
      unitType: "kg",
      pricePerKg: "88.00",
      origin: "Norway",
      faoArea: "FAO 27",
      vatRate: "6.00",
    },
    {
      sku: "CEP-001",
      nameNl: "Pijlinktvis (schoongemaakt)",
      nameFr: "Calmar (nettoyé)",
      nameEn: "Squid (cleaned)",
      latinName: "Loligo vulgaris",
      category: "cephalopod",
      unitType: "kg",
      pricePerKg: "16.50",
      origin: "Portugal",
      faoArea: "FAO 27",
      vatRate: "6.00",
    },
    {
      sku: "SMK-001",
      nameNl: "Gerookte zalm (gesneden)",
      nameFr: "Saumon fumé (tranché)",
      nameEn: "Smoked salmon (sliced)",
      latinName: "Salmo salar",
      category: "smoked",
      unitType: "kg",
      pricePerKg: "34.00",
      standardBoxWeightKg: "1.000",
      origin: "Scotland",
      faoArea: "FAO 27",
      certifications: ["ASC"],
      vatRate: "6.00",
    },
  ]);

  console.log("  products: 12 sample SKUs");

  console.log("Done.");
  process.exit(0);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
