import { PrismaClient } from '../generated/prisma/client';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import * as bcrypt from 'bcrypt';
import 'dotenv/config';

async function main() {
  const adapter = new PrismaMariaDb({
    host: process.env.DATABASE_HOST || 'localhost',
    port: Number(process.env.DATABASE_PORT) || 3306,
    user: process.env.DATABASE_USER || 'root',
    password: process.env.DATABASE_PASSWORD || '',
    database: process.env.DATABASE_NAME || 'dev-pos',
    timezone: process.env.DATABASE_TIMEZONE || 'Asia/Jakarta',
    connectionLimit: 5,
    allowPublicKeyRetrieval: true,
  });

  const prisma = new PrismaClient({ adapter });

  console.log('Seeding database...');

  const saltRounds = Number(process.env.BCRYPT_SALT_ROUND) || 10;

  // 1. Seed tenant "Kopi Rembulan", initials "KO"
  const tenantSettings = {
    address: 'Jl. Melati Raya No. 12, Bandung, Jawa Barat 40132',
    phone_number: '022-1234567',
    receipt_footer: 'Terima kasih sudah berkunjung!',
    tax_percent: 11,
    service_charge_percent: 5,
    service_dine_in_only: true,
    rounding_unit: 100,
  };
  let tenant = await prisma.master_tenant.findFirst({
    where: { name: 'Kopi Rembulan' },
  });

  if (!tenant) {
    tenant = await prisma.master_tenant.create({
      data: {
        name: 'Kopi Rembulan',
        initials: 'KO',
        ...tenantSettings,
      },
    });
    console.log(`Tenant created: ${tenant.name} (${tenant.initials})`);
  } else {
    tenant = await prisma.master_tenant.update({
      where: { id: tenant.id },
      data: {
        name: 'Kopi Rembulan',
        initials: 'KO',
        // Jangan timpa setting yang sudah diubah pemilik; isi bila masih kosong
        address: tenant.address ?? tenantSettings.address,
        phone_number: tenant.phone_number ?? tenantSettings.phone_number,
        receipt_footer: tenant.receipt_footer ?? tenantSettings.receipt_footer,
      },
    });
    console.log(`Tenant updated: ${tenant.name} (${tenant.initials})`);
  }

  // 2. Seed users
  // - kasir@pos.com / kasir123 (Ayu Lestari), role "Kasir", PIN 3456
  // - pemilik@pos.com / pemilik123, role "Pemilik", PIN 1234
  // - supervisor@pos.com / supervisor123, role "Supervisor", PIN 2345
  const usersToSeed = [
    {
      email: 'kasir@pos.com',
      name: 'Ayu Lestari',
      phoneNumber: '081234567890',
      passwordRaw: 'kasir123',
      role: 'Kasir',
      pinRaw: '3456',
    },
    {
      email: 'pemilik@pos.com',
      name: 'Pemilik Kopi Rembulan',
      phoneNumber: '081234567891',
      passwordRaw: 'pemilik123',
      role: 'Pemilik',
      pinRaw: '1234',
    },
    {
      email: 'supervisor@pos.com',
      name: 'Supervisor Kopi Rembulan',
      phoneNumber: '081234567892',
      passwordRaw: 'supervisor123',
      role: 'Supervisor',
      pinRaw: '2345',
    },
  ];

  for (const userItem of usersToSeed) {
    const hashedPassword = await bcrypt.hash(userItem.passwordRaw, saltRounds);
    const pinHash = await bcrypt.hash(userItem.pinRaw, saltRounds);

    let user = await prisma.master_user.findUnique({
      where: { email: userItem.email },
    });

    if (!user) {
      user = await prisma.master_user.create({
        data: {
          tenant_id: tenant.id,
          name: userItem.name,
          email: userItem.email,
          phone_number: userItem.phoneNumber,
          role: userItem.role,
          password: hashedPassword,
          pin_hash: pinHash,
        },
      });
      console.log(
        `User created: ${user.name} (${user.email}) - Role: ${user.role}`,
      );
    } else {
      user = await prisma.master_user.update({
        where: { email: userItem.email },
        data: {
          tenant_id: tenant.id,
          name: userItem.name,
          phone_number: userItem.phoneNumber,
          role: userItem.role,
          password: hashedPassword,
          pin_hash: pinHash,
        },
      });
      console.log(
        `User updated: ${user.name} (${user.email}) - Role: ${user.role}`,
      );
    }
  }

  // 3. Kategori
  const categoryNames = ['Minuman', 'Makanan', 'Dessert'];
  const categoryIds = new Map<string, number>();
  for (const [index, name] of categoryNames.entries()) {
    const category = await prisma.master_category.upsert({
      where: { tenant_id_name: { tenant_id: tenant.id, name } },
      update: {},
      create: { tenant_id: tenant.id, name, sort_order: index },
    });
    categoryIds.set(name, category.id);
  }
  console.log(`Categories ready: ${categoryNames.join(', ')}`);

  // Varian contoh untuk minuman
  const drinkVariants = [
    { name: 'Regular', price_delta: 0 },
    { name: 'Large', price_delta: 5000 },
  ];

  // 4. Mock UI Products
  const mockProducts = [
    {
      name: 'Iced Matcha Latte',
      sku: 'MTC-001',
      category: 'Minuman',
      price: 25000,
      stock: 45,
      is_active: true,
      image_url: '/assets/kasir/matcha.png',
      description: 'Minuman matcha segar dingin khas Jepang',
    },
    {
      name: 'Roti Bakar Cokelat',
      sku: 'RTB-002',
      category: 'Makanan',
      price: 18000,
      stock: 15,
      is_active: true,
      image_url: '/assets/kasir/matcha.png',
      description: 'Roti bakar empuk isi limpahan cokelat lezat',
    },
    {
      name: 'Croissant Butter',
      sku: 'CRS-003',
      category: 'Makanan',
      price: 24000,
      stock: 8,
      is_active: true,
      image_url: '/assets/kasir/matcha.png',
      description: 'Pastry renyah dengan aroma mentega premium',
    },
    {
      name: 'Matcha Mille Crepes',
      sku: 'MLC-004',
      category: 'Dessert',
      price: 35000,
      stock: 3,
      is_active: true,
      image_url: '/assets/kasir/matcha.png',
      description: 'Lapisan crepe lembut rasa matcha dengan cream lezat',
    },
    {
      name: 'Cheesecake Slice',
      sku: 'CHK-005',
      category: 'Dessert',
      price: 32000,
      stock: 12,
      is_active: true,
      image_url: '/assets/kasir/matcha.png',
      description: 'Potongan cheese cake creamy kaya keju gurih',
    },
    {
      name: 'Espresso Single',
      sku: 'ESP-006',
      category: 'Minuman',
      price: 18000,
      stock: 50,
      is_active: true,
      image_url: '/assets/kasir/matcha.png',
      description: 'Ekstraksi kopi murni kaya aroma dan crema',
    },
    {
      name: 'Americano Ice',
      sku: 'AMR-007',
      category: 'Minuman',
      price: 22000,
      stock: 35,
      is_active: true,
      image_url: '/assets/kasir/matcha.png',
      description: 'Espresso dingin dipadukan air segar',
    },
    {
      name: 'Caramel Macchiato',
      sku: 'CRM-008',
      category: 'Minuman',
      price: 28000,
      stock: 0,
      is_active: false,
      image_url: '/assets/kasir/matcha.png',
      description: 'Paduan espresso, susu vanilla, dan sirup karamel legit',
    },
  ];

  for (const item of mockProducts) {
    const existing = await prisma.master_product.findFirst({
      where: {
        OR: [{ name: item.name }, { sku: item.sku }],
      },
      include: {
        master_price: {
          orderBy: { created_at: 'desc' },
          take: 1,
        },
      },
    });

    if (!existing) {
      await prisma.master_product.create({
        data: {
          name: item.name,
          sku: item.sku,
          description: item.description,
          tenant_id: tenant.id,
          category_id: categoryIds.get(item.category),
          stock: item.stock,
          is_active: item.is_active,
          image_url: item.image_url,
          master_price: {
            create: {
              price: item.price,
            },
          },
          variants:
            item.category === 'Minuman'
              ? {
                  create: drinkVariants.map((v, i) => ({
                    ...v,
                    sort_order: i,
                  })),
                }
              : undefined,
        },
      });
      console.log(`Created product: ${item.name} (${item.sku})`);
    } else {
      await prisma.master_product.update({
        where: { id: existing.id },
        data: {
          sku: item.sku,
          description: item.description,
          tenant_id: tenant.id,
          category_id: categoryIds.get(item.category),
          stock: item.stock,
          is_active: item.is_active,
          image_url: item.image_url,
        },
      });

      if (item.category === 'Minuman') {
        const variantCount = await prisma.master_product_variant.count({
          where: { product_id: existing.id },
        });
        if (variantCount === 0) {
          await prisma.master_product_variant.createMany({
            data: drinkVariants.map((v, i) => ({
              ...v,
              product_id: existing.id,
              sort_order: i,
            })),
          });
        }
      }

      const currentPrice = existing.master_price[0]?.price;
      if (currentPrice !== item.price) {
        await prisma.master_price.create({
          data: {
            product_id: existing.id,
            price: item.price,
          },
        });
      }
      console.log(`Updated product: ${item.name} (${item.sku})`);
    }
  }

  await prisma.$disconnect();
  console.log('Seeding completed successfully.');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
