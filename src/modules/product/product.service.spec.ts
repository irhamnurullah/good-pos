import { Test, TestingModule } from '@nestjs/testing';
import { ProductService } from './product.service';
import { PrismaService } from '@database/prisma/prisma.service';
import { NotFoundException } from '@nestjs/common';

describe('ProductService', () => {
  let service: ProductService;
  let prisma: PrismaService;

  const mockPrisma = {
    master_product: {
      create: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    master_price: {
      create: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProductService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<ProductService>(ProductService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create a new product with initial price in master_price', async () => {
      const dto = {
        name: 'Kopi Susu',
        sku: 'KPS-001',
        description: 'Kopi susu gula aren',
        category: 'beverage',
        stock: 50,
        is_active: true,
        image_url: 'http://example.com/kopi.jpg',
        price: 18000,
      };
      const created = {
        id: 1,
        name: dto.name,
        sku: dto.sku,
        description: dto.description,
        category: dto.category,
        stock: dto.stock,
        is_active: dto.is_active,
        image_url: dto.image_url,
        created_at: new Date(),
        updated_at: new Date(),
        master_price: [{ id: 1, product_id: 1, price: 18000 }],
      };
      mockPrisma.master_product.create.mockResolvedValue(created);

      const result = await service.create(dto);

      expect(mockPrisma.master_product.create).toHaveBeenCalledWith({
        data: {
          name: dto.name,
          sku: dto.sku,
          description: dto.description,
          category: dto.category,
          stock: dto.stock,
          is_active: dto.is_active,
          image_url: dto.image_url,
          master_price: {
            create: {
              price: dto.price,
            },
          },
        },
        include: {
          master_price: {
            orderBy: { created_at: 'desc' },
            take: 1,
          },
        },
      });
      expect(result).toEqual(created);
    });
  });

  describe('findAll', () => {
    it('should find all products with latest price without query', async () => {
      const products = [
        {
          id: 1,
          name: 'Kopi Susu',
          category: 'beverage',
          master_price: [{ price: 18000 }],
        },
      ];
      mockPrisma.master_product.findMany.mockResolvedValue(products);

      const result = await service.findAll();

      expect(mockPrisma.master_product.findMany).toHaveBeenCalledWith({
        where: {},
        include: {
          master_price: {
            orderBy: { created_at: 'desc' },
            take: 1,
          },
        },
      });
      expect(result).toEqual(products);
    });

    it('should find products with search and category filters', async () => {
      const query = { search: 'Kopi', category: 'beverage' };
      mockPrisma.master_product.findMany.mockResolvedValue([]);

      await service.findAll(query);

      expect(mockPrisma.master_product.findMany).toHaveBeenCalledWith({
        where: {
          name: { contains: 'Kopi' },
          category: { equals: 'beverage' },
        },
        include: {
          master_price: {
            orderBy: { created_at: 'desc' },
            take: 1,
          },
        },
      });
    });
  });

  describe('findOne', () => {
    it('should return product with price history if found', async () => {
      const product = {
        id: 1,
        name: 'Kopi Susu',
        master_price: [
          { id: 2, price: 20000 },
          { id: 1, price: 18000 },
        ],
      };
      mockPrisma.master_product.findUnique.mockResolvedValue(product);

      const result = await service.findOne(1);

      expect(mockPrisma.master_product.findUnique).toHaveBeenCalledWith({
        where: { id: 1 },
        include: {
          master_price: {
            orderBy: { created_at: 'desc' },
          },
        },
      });
      expect(result).toEqual(product);
    });

    it('should throw NotFoundException if product not found', async () => {
      mockPrisma.master_product.findUnique.mockResolvedValue(null);

      await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('should update product if product exists', async () => {
      const existing = { id: 1, name: 'Kopi Susu', master_price: [] };
      const dto = { name: 'Kopi Susu Mantap' };
      const updated = { id: 1, name: 'Kopi Susu Mantap' };

      mockPrisma.master_product.findUnique.mockResolvedValue(existing);
      mockPrisma.master_product.update.mockResolvedValue(updated);

      const result = await service.update(1, dto);

      expect(mockPrisma.master_product.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: dto,
      });
      expect(result).toEqual(updated);
    });

    it('should throw NotFoundException on update if product not found', async () => {
      mockPrisma.master_product.findUnique.mockResolvedValue(null);

      await expect(service.update(999, { name: 'New' })).rejects.toThrow(
        NotFoundException,
      );
      expect(mockPrisma.master_product.update).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('should delete product if product exists', async () => {
      const existing = { id: 1, name: 'Kopi Susu', master_price: [] };
      mockPrisma.master_product.findUnique.mockResolvedValue(existing);
      mockPrisma.master_product.delete.mockResolvedValue(existing);

      const result = await service.remove(1);

      expect(mockPrisma.master_product.delete).toHaveBeenCalledWith({
        where: { id: 1 },
      });
      expect(result).toEqual(existing);
    });

    it('should throw NotFoundException on remove if product not found', async () => {
      mockPrisma.master_product.findUnique.mockResolvedValue(null);

      await expect(service.remove(999)).rejects.toThrow(NotFoundException);
      expect(mockPrisma.master_product.delete).not.toHaveBeenCalled();
    });
  });

  describe('setPrice', () => {
    it('should create new master_price entry for existing product', async () => {
      const existing = { id: 1, name: 'Kopi Susu', master_price: [] };
      const dto = { price: 22000 };
      const createdPrice = {
        id: 3,
        product_id: 1,
        price: 22000,
        created_at: new Date(),
        updated_at: new Date(),
      };

      mockPrisma.master_product.findUnique.mockResolvedValue(existing);
      mockPrisma.master_price.create.mockResolvedValue(createdPrice);

      const result = await service.setPrice(1, dto);

      expect(mockPrisma.master_price.create).toHaveBeenCalledWith({
        data: {
          product_id: 1,
          price: 22000,
        },
      });
      expect(result).toEqual(createdPrice);
    });

    it('should throw NotFoundException on setPrice if product not found', async () => {
      mockPrisma.master_product.findUnique.mockResolvedValue(null);

      await expect(service.setPrice(999, { price: 20000 })).rejects.toThrow(
        NotFoundException,
      );
      expect(mockPrisma.master_price.create).not.toHaveBeenCalled();
    });
  });
});
