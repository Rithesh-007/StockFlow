const path = require('path');
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const Category = require('./models/Category');
const Product = require('./models/Product');
const StockHistory = require('./models/StockHistory');
const Supplier = require('./models/Supplier');
const User = require('./models/User');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const img = (id, width = 900, height = 650) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&h=${height}&q=80`;

const categories = [
  {
    name: 'Computer Accessories',
    description: 'Keyboards, mice, webcams, hubs, and everyday desktop peripherals.',
    image: img('photo-1516321318423-f06f85e504b3')
  },
  {
    name: 'Audio',
    description: 'Speakers, headphones, microphones, and portable audio gear.',
    image: img('photo-1545454675-3531b543be5d')
  },
  {
    name: 'Storage',
    description: 'Solid state drives, flash drives, memory cards, and backup hardware.',
    image: img('photo-1597872200969-2b65d56bd16b')
  },
  {
    name: 'Networking',
    description: 'Routers, switches, adapters, and structured connectivity products.',
    image: img('photo-1558494949-ef010cbdcc31')
  },
  {
    name: 'Power',
    description: 'Power banks, chargers, UPS units, and cables.',
    image: img('photo-1609091839311-d5365f9ff1c5')
  },
  {
    name: 'Office Equipment',
    description: 'Scanners, label makers, document tools, and workstation equipment.',
    image: img('photo-1497366754035-f200968a6e72')
  },
  {
    name: 'Displays',
    description: 'Monitors, webcams, display adapters, and presentation screens.',
    image: img('photo-1527443224154-c4a3942d3acf')
  },
  {
    name: 'Components',
    description: 'RAM, processors, cooling, cases, and upgrade components.',
    image: img('photo-1518770660439-4636190af475')
  }
];

const suppliers = [
  ['Avery Tech Supply', 'Avery Distribution', 'orders@averytech.example', '+1 212 555 0187'],
  ['BluePeak Wholesale', 'BluePeak Systems', 'sales@bluepeak.example', '+1 415 555 0130'],
  ['CircuitLane Imports', 'CircuitLane LLC', 'support@circuitlane.example', '+1 312 555 0144'],
  ['Northline Electronics', 'Northline Group', 'hello@northline.example', '+1 646 555 0192'],
  ['BrightDesk Partners', 'BrightDesk Inc.', 'procurement@brightdesk.example', '+1 206 555 0161'],
  ['VoltEdge Supply Co.', 'VoltEdge', 'sales@voltedge.example', '+1 305 555 0122'],
  ['MetroWare Logistics', 'MetroWare', 'contact@metroware.example', '+1 617 555 0159'],
  ['Summit Office Hub', 'Summit Office', 'orders@summithub.example', '+1 720 555 0170'],
  ['Nexora Components', 'Nexora Labs', 'business@nexora.example', '+1 929 555 0115'],
  ['GreenBox Tech', 'GreenBox Commerce', 'care@greenbox.example', '+1 503 555 0181']
].map(([name, company, email, phone]) => ({
  name,
  company,
  email,
  phone,
  address: '1200 Market Street, Suite 400, New York, NY',
  website: `https://${company.toLowerCase().replace(/[^a-z0-9]+/g, '')}.example`,
  notes: 'Preferred vendor for recurring stock replenishment.'
}));

const productSeeds = [
  ['Wireless Mouse', 'SF-MSE-1001', 'Ergonomic wireless mouse with adjustable DPI and quiet clicks.', 'Computer Accessories', 18, 34.99, 46, 12, 140, img('photo-1615663245857-ac93bb7c39e7')],
  ['Mechanical Keyboard', 'SF-KBD-1002', 'Hot-swappable mechanical keyboard with backlit keys.', 'Computer Accessories', 52, 89.99, 14, 10, 80, img('photo-1587829741301-dc798b83add3')],
  ['USB-C Hub', 'SF-HUB-1003', 'Seven-in-one aluminum USB-C dock for laptops and tablets.', 'Computer Accessories', 24, 49.99, 8, 12, 90, img('photo-1625842268584-8f3296236761')],
  ['Laptop Stand', 'SF-STN-1004', 'Adjustable aluminum laptop stand for ergonomic workstations.', 'Office Equipment', 21, 42.5, 32, 10, 100, img('photo-1527443154391-507e9dc6c5cc')],
  ['HDMI Cable 2m', 'SF-CBL-1005', 'Durable 4K HDMI cable for displays and conference rooms.', 'Displays', 4, 12.99, 0, 20, 300, img('photo-1558618666-fcd25c85cd64')],
  ['1080p Webcam', 'SF-WEB-1006', 'Full HD webcam with autofocus and privacy shutter.', 'Displays', 34, 69.99, 18, 8, 75, img('photo-1587825140708-dfaf72ae4b04')],
  ['Bluetooth Speaker', 'SF-SPK-1007', 'Portable speaker with clear audio and long battery life.', 'Audio', 28, 59.99, 23, 9, 80, img('photo-1608043152269-423dbba4e7e1')],
  ['1TB NVMe SSD', 'SF-SSD-1008', 'High-speed PCIe NVMe drive for workstation upgrades.', 'Storage', 55, 99.99, 11, 10, 70, img('photo-1597872200969-2b65d56bd16b')],
  ['16GB DDR4 RAM', 'SF-RAM-1009', 'Reliable desktop memory module for business workstations.', 'Components', 31, 64.99, 29, 14, 120, img('photo-1562976540-1502c2145186')],
  ['10000mAh Power Bank', 'SF-PWR-1010', 'Slim USB-C power bank for phones and accessories.', 'Power', 17, 32.99, 55, 15, 160, img('photo-1609091839311-d5365f9ff1c5')],
  ['Wi-Fi 6 Router', 'SF-NET-1011', 'Dual-band router for small office networks.', 'Networking', 64, 129.99, 7, 8, 40, img('photo-1606904825846-647eb07f5be2')],
  ['Gigabit Switch 8-Port', 'SF-NET-1012', 'Compact unmanaged switch for desks and small racks.', 'Networking', 22, 44.99, 20, 8, 80, img('photo-1544197150-b99a580bb7a8')],
  ['Noise-Canceling Headphones', 'SF-AUD-1013', 'Wireless headphones for focused office work.', 'Audio', 73, 149.99, 6, 7, 60, img('photo-1505740420928-5e560c06d30e')],
  ['USB Flash Drive 128GB', 'SF-USB-1014', 'Fast compact USB drive for document transfers.', 'Storage', 8, 18.99, 72, 25, 250, img('photo-1618410320928-25228d811631')],
  ['Document Scanner', 'SF-OFC-1015', 'Duplex scanner for invoices, receipts, and records.', 'Office Equipment', 112, 219.99, 4, 5, 20, img('photo-1588702547919-26089e690ecc')],
  ['27-inch Monitor', 'SF-DSP-1016', 'QHD IPS monitor for productivity workstations.', 'Displays', 148, 269.99, 12, 6, 35, img('photo-1527443224154-c4a3942d3acf')],
  ['65W USB-C Charger', 'SF-PWR-1017', 'Compact GaN charger for laptops and phones.', 'Power', 19, 39.99, 37, 12, 140, img('photo-1583863788434-e58a36330cf0')],
  ['Cat6 Ethernet Cable', 'SF-NET-1018', 'Reliable patch cable for office networking.', 'Networking', 3, 9.99, 110, 30, 400, img('photo-1558494949-ef010cbdcc31')],
  ['Web Conference Microphone', 'SF-AUD-1019', 'USB condenser microphone for meeting rooms.', 'Audio', 44, 84.99, 9, 8, 45, img('photo-1590602847861-f357a9332bbc')],
  ['Laptop Backpack', 'SF-BAG-1020', 'Water-resistant backpack for laptops and accessories.', 'Office Equipment', 27, 54.99, 24, 8, 90, img('photo-1553062407-98eeb64c6a62')],
  ['Wireless Presenter', 'SF-OFC-1021', 'Presentation remote with laser pointer and USB receiver.', 'Office Equipment', 12, 24.99, 17, 9, 80, img('photo-1542744094-3a31f272c490')],
  ['2TB External Hard Drive', 'SF-HDD-1022', 'Portable backup drive for teams and archives.', 'Storage', 63, 119.99, 13, 7, 50, img('photo-1531492746076-161ca9bcad58')],
  ['USB-C to HDMI Adapter', 'SF-DSP-1023', 'Portable 4K adapter for laptops and monitors.', 'Displays', 15, 29.99, 41, 15, 120, img('photo-1625842268584-8f3296236761')],
  ['Desktop UPS 600VA', 'SF-PWR-1024', 'Battery backup and surge protection for desktops.', 'Power', 58, 109.99, 5, 5, 30, img('photo-1620288627223-53302f4e8c74')],
  ['CPU Cooling Fan', 'SF-CMP-1025', 'Quiet 120mm fan for desktop builds and repairs.', 'Components', 9, 19.99, 64, 18, 200, img('photo-1587202372775-e229f172b9d7')]
];

const seed = async () => {
  await connectDB();

  await Promise.all([
    User.deleteMany({}),
    Product.deleteMany({}),
    Category.deleteMany({}),
    Supplier.deleteMany({}),
    StockHistory.deleteMany({})
  ]);

  const admin = await User.create({
    name: 'Admin',
    email: 'admin@stockflow.local',
    password: 'Admin@12345',
    role: 'admin'
  });

  const createdCategories = await Category.insertMany(categories);
  const createdSuppliers = await Supplier.insertMany(suppliers);

  const categoryByName = new Map(createdCategories.map((category) => [category.name, category]));
  const products = [];

  productSeeds.forEach((seedItem, index) => {
    const [name, sku, description, categoryName, purchasePrice, sellingPrice, quantity, minStock, maxStock, image] = seedItem;
    const supplier = createdSuppliers[index % createdSuppliers.length];

    products.push({
      name,
      sku,
      description,
      category: categoryByName.get(categoryName)._id,
      supplier: supplier._id,
      purchasePrice,
      sellingPrice,
      quantity,
      minStock,
      maxStock,
      image
    });
  });

  const createdProducts = await Product.insertMany(products);

  const histories = [];
  createdProducts.forEach((product, index) => {
    if (product.quantity > 0) {
      histories.push({
        productId: product._id,
        productName: product.name,
        productSku: product.sku,
        action: 'stock-in',
        quantity: product.quantity,
        previousStock: 0,
        newStock: product.quantity,
        reason: 'Opening Stock',
        notes: 'Seeded opening stock balance.',
        userId: admin._id,
        createdAt: new Date(Date.now() - (index + 2) * 36 * 60 * 60 * 1000),
        updatedAt: new Date(Date.now() - (index + 2) * 36 * 60 * 60 * 1000)
      });
    }

    if (index % 3 === 0 && product.quantity > 3) {
      const movementQty = Math.min(4, product.quantity - 1);
      histories.push({
        productId: product._id,
        productName: product.name,
        productSku: product.sku,
        action: 'stock-out',
        quantity: movementQty,
        previousStock: product.quantity + movementQty,
        newStock: product.quantity,
        reason: 'Sale',
        notes: 'Recent outbound movement for reporting sample.',
        userId: admin._id,
        createdAt: new Date(Date.now() - (index + 1) * 6 * 60 * 60 * 1000),
        updatedAt: new Date(Date.now() - (index + 1) * 6 * 60 * 60 * 1000)
      });
    }
  });

  await StockHistory.insertMany(histories);

  console.log('StockFlow seed complete.');
  console.log('Admin login: admin@stockflow.local / Admin@12345');
  await mongoose.disconnect();
};

seed().catch(async (error) => {
  console.error(error);
  await mongoose.disconnect();
  process.exit(1);
});
