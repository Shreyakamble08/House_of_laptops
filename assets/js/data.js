/* Central store data. Edit this file to change the brand, catalogue, prices and images. */
const STORE = {
  name: 'Northbit',
  tagline: 'Laptops, chosen well',
  phone: '+91 00000 00000',
  email: 'support@example.com',
  address: 'Your business address, City, State, PIN code',
  hours: 'Monday to Saturday, 10:00 am to 7:00 pm IST',
  freeShippingAbove: 50000,
  shippingFee: 499,
  gstRate: 0.18,          // prices are treated as GST-inclusive
  codEnabled: true
};

const CATEGORIES = {
  gaming:   { name: 'Gaming Laptops', icon: 'fa-gamepad', desc: 'Dedicated graphics, fast displays and cooling built for long sessions.' },
  business: { name: 'Business Laptops', icon: 'fa-briefcase', desc: 'Dependable, secure machines for meetings, spreadsheets and travel.' },
  student:  { name: 'Student Laptops', icon: 'fa-graduation-cap', desc: 'Light, affordable laptops that last through a day of classes.' },
  creator:  { name: 'Creator and Professional', icon: 'fa-pen-nib', desc: 'Colour-rich screens and the power for video, 3D and design work.' },
  ultrabook:{ name: 'Ultrabooks', icon: 'fa-feather', desc: 'Thin and light premium laptops with long battery life.' },
  everyday: { name: 'Everyday Laptops', icon: 'fa-house-laptop', desc: 'Good value for browsing, streaming and home admin.' }
};

const BRANDS = ['Apple','Dell','HP','Lenovo','ASUS','Acer','MSI','Samsung','Microsoft','LG'];

/* Row: id, brand, model, categories, processor, ram(GB), storage(GB), size(in), panel, graphics, gpuType, os, price, mrp, rating, reviews, popularity, added, battery, weight(kg) */
const RAW = [
 ['mba13-m3','Apple','MacBook Air 13 (M3)',['ultrabook','student'],'Apple M3 8-core',16,512,13.6,'Liquid Retina, 2560×1664','Apple 10-core GPU','Integrated','macOS',114900,134900,4.8,1284,98,'2026-06-10','Up to 18 hours',1.24],
 ['mbp14-m4pro','Apple','MacBook Pro 14 (M4 Pro)',['creator','business'],'Apple M4 Pro 12-core',24,512,14.2,'Liquid Retina XDR, 120Hz','Apple 16-core GPU','Integrated','macOS',189900,199900,4.9,642,92,'2026-09-02','Up to 22 hours',1.60],
 ['mbp16-m4max','Apple','MacBook Pro 16 (M4 Max)',['creator'],'Apple M4 Max 14-core',36,1024,16.2,'Liquid Retina XDR, 120Hz','Apple 32-core GPU','Integrated','macOS',334900,349900,4.9,188,60,'2026-08-18','Up to 21 hours',2.14],
 ['dell-xps13','Dell','XPS 13 9345',['ultrabook','business'],'Snapdragon X Elite X1E-80-100',16,512,13.4,'FHD+, 120Hz','Qualcomm Adreno','Integrated','Windows 11 Home',124990,149990,4.4,311,70,'2026-07-21','Up to 20 hours',1.19],
 ['dell-latitude5450','Dell','Latitude 5450',['business'],'Intel Core Ultra 5 125U',16,512,14,'FHD anti-glare','Intel Graphics','Integrated','Windows 11 Pro',89990,108000,4.3,204,55,'2026-03-14','Up to 12 hours',1.39],
 ['dell-inspiron15','Dell','Inspiron 15 3530',['everyday','student'],'Intel Core i5-1334U',16,512,15.6,'FHD, 120Hz','Intel Iris Xe','Integrated','Windows 11 Home',54990,68990,4.2,2210,90,'2025-11-05','Up to 8 hours',1.66],
 ['dell-g15','Dell','G15 5530',['gaming'],'Intel Core i7-13650HX',16,1024,15.6,'FHD, 165Hz','NVIDIA RTX 4060 8GB','Dedicated','Windows 11 Home',104990,129990,4.4,873,84,'2026-02-11','Up to 6 hours',2.81],
 ['hp-pavilion14','HP','Pavilion Plus 14',['student','everyday'],'AMD Ryzen 5 8645HS',16,512,14,'2.8K OLED, 120Hz','AMD Radeon 760M','Integrated','Windows 11 Home',68999,82999,4.3,945,80,'2026-05-02','Up to 10 hours',1.44],
 ['hp-elitebook840','HP','EliteBook 840 G11',['business'],'Intel Core Ultra 7 155U',16,512,14,'WUXGA anti-glare','Intel Graphics','Integrated','Windows 11 Pro',129999,154999,4.5,156,48,'2026-04-19','Up to 13 hours',1.40],
 ['hp-omen16','HP','Omen 16',['gaming','creator'],'Intel Core i7-14700HX',16,1024,16.1,'QHD, 240Hz','NVIDIA RTX 4070 8GB','Dedicated','Windows 11 Home',159999,184999,4.6,402,76,'2026-08-07','Up to 6 hours',2.37],
 ['hp-15s','HP','Laptop 15s',['everyday','student'],'AMD Ryzen 3 7320U',8,512,15.6,'FHD anti-glare','AMD Radeon 610M','Integrated','Windows 11 Home',36999,47999,4.0,3120,88,'2025-09-12','Up to 9 hours',1.59],
 ['lenovo-x1','Lenovo','ThinkPad X1 Carbon Gen 12',['business','ultrabook'],'Intel Core Ultra 7 155H',32,1024,14,'2.8K OLED, 120Hz','Intel Arc','Integrated','Windows 11 Pro',189990,229990,4.7,238,66,'2026-06-28','Up to 14 hours',1.09],
 ['lenovo-legion5','Lenovo','Legion Pro 5i',['gaming'],'Intel Core i9-14900HX',32,1024,16,'WQXGA, 240Hz','NVIDIA RTX 4070 8GB','Dedicated','Windows 11 Home',174990,209990,4.7,517,86,'2026-09-20','Up to 5 hours',2.50],
 ['lenovo-slim3','Lenovo','IdeaPad Slim 3',['student','everyday'],'Intel Core i3-1315U',8,512,15.6,'FHD anti-glare','Intel UHD','Integrated','Windows 11 Home',34990,49990,4.1,2784,94,'2025-10-01','Up to 8 hours',1.62],
 ['lenovo-yoga7','Lenovo','Yoga Slim 7i Aura',['ultrabook','student'],'Intel Core Ultra 7 258V',32,1024,15.3,'2.8K, 120Hz touch','Intel Arc 140V','Integrated','Windows 11 Home',149990,169990,4.6,129,58,'2026-10-15','Up to 20 hours',1.53],
 ['asus-g14','ASUS','ROG Zephyrus G14',['gaming','creator'],'AMD Ryzen AI 9 HX 370',32,1024,14,'3K OLED, 120Hz','NVIDIA RTX 4070 8GB','Dedicated','Windows 11 Home',179990,199990,4.7,366,82,'2026-10-02','Up to 10 hours',1.50],
 ['asus-tuf15','ASUS','TUF Gaming A15',['gaming'],'AMD Ryzen 7 7435HS',16,512,15.6,'FHD, 144Hz','NVIDIA RTX 4050 6GB','Dedicated','Windows 11 Home',76990,98990,4.3,1892,96,'2026-01-25','Up to 7 hours',2.30],
 ['asus-zen14','ASUS','Zenbook 14 OLED',['ultrabook','business'],'Intel Core Ultra 5 125H',16,512,14,'3K OLED, 120Hz','Intel Arc','Integrated','Windows 11 Home',89990,111990,4.5,688,78,'2026-05-30','Up to 15 hours',1.28],
 ['asus-vivo15','ASUS','Vivobook 15',['everyday','student'],'Intel Core i5-1235U',8,512,15.6,'FHD','Intel Iris Xe','Integrated','Windows 11 Home',44990,62990,4.1,2015,83,'2025-12-18','Up to 7 hours',1.70],
 ['asus-proart','ASUS','ProArt P16',['creator'],'AMD Ryzen AI 9 HX 370',64,2048,16,'4K OLED touch','NVIDIA RTX 4070 8GB','Dedicated','Windows 11 Pro',269990,299990,4.6,74,40,'2026-11-04','Up to 10 hours',1.85],
 ['acer-aspire5','Acer','Aspire 5',['everyday','student'],'Intel Core i5-13420H',16,512,15.6,'FHD IPS','Intel UHD','Integrated','Windows 11 Home',48990,65999,4.1,1540,79,'2026-02-02','Up to 8 hours',1.78],
 ['acer-nitro','Acer','Nitro V 15',['gaming','student'],'Intel Core i5-13420H',16,512,15.6,'FHD, 144Hz','NVIDIA RTX 4050 6GB','Dedicated','Windows 11 Home',69990,92990,4.2,1103,87,'2026-04-04','Up to 6 hours',2.11],
 ['acer-swiftgo','Acer','Swift Go 14',['ultrabook','student'],'Intel Core Ultra 5 125H',16,512,14,'2.8K OLED, 90Hz','Intel Arc','Integrated','Windows 11 Home',66990,89990,4.3,498,64,'2026-07-09','Up to 12 hours',1.32],
 ['msi-katana','MSI','Katana 15',['gaming'],'Intel Core i7-13620H',16,1024,15.6,'FHD, 144Hz','NVIDIA RTX 4060 8GB','Dedicated','Windows 11 Home',94990,119990,4.2,774,72,'2026-03-27','Up to 5 hours',2.25],
 ['msi-creator','MSI','Creator Z17 HX Studio',['creator'],'Intel Core i9-13950HX',64,2048,17,'QHD+, 165Hz touch','NVIDIA RTX 4070 8GB','Dedicated','Windows 11 Pro',279990,319990,4.4,52,30,'2026-01-09','Up to 7 hours',2.49],
 ['samsung-book4pro','Samsung','Galaxy Book4 Pro',['ultrabook','business'],'Intel Core Ultra 7 155H',16,512,14,'3K AMOLED, 120Hz','Intel Arc','Integrated','Windows 11 Home',131990,163990,4.5,263,62,'2026-03-08','Up to 18 hours',1.23],
 ['samsung-book4','Samsung','Galaxy Book4',['everyday','business'],'Intel Core 5 120U',16,512,15.6,'FHD anti-glare','Intel Graphics','Integrated','Windows 11 Home',62990,78990,4.2,431,59,'2026-06-02','Up to 10 hours',1.55],
 ['ms-laptop7','Microsoft','Surface Laptop 7',['ultrabook','business','student'],'Snapdragon X Plus X1P-64-100',16,512,13.8,'PixelSense, 120Hz touch','Qualcomm Adreno','Integrated','Windows 11 Home',116999,139999,4.4,197,68,'2026-08-29','Up to 20 hours',1.34],
 ['ms-studio2','Microsoft','Surface Laptop Studio 2',['creator'],'Intel Core i7-13700H',32,1024,14.4,'PixelSense Flow, 120Hz touch','NVIDIA RTX 4050 6GB','Dedicated','Windows 11 Home',249999,274999,4.3,61,28,'2025-08-20','Up to 18 hours',1.98],
 ['lg-gram16','LG','Gram 16',['ultrabook','business'],'Intel Core Ultra 7 155H',16,1024,16,'WQXGA anti-glare','Intel Arc','Integrated','Windows 11 Home',124990,159990,4.4,142,45,'2026-11-18','Up to 19 hours',1.19]
];


const PRODUCTS = RAW.map(r => {
  const [
    id, brand, model, categories, processor, ram, storage,
    size, panel, graphics, gpuType, os, price, mrp,
    rating, reviews, popularity, added, battery, weight
  ] = r;

  return {
    id,
    brand,
    model,
    categories,
    processor,
    ram,
    storage,
    size,
    panel,
    graphics,
    gpuType,
    os,
    price,
    mrp,
    rating,
    reviews,
    popularity,
    added,
    battery,
    weight,

    discount: Math.round((1 - price / mrp) * 100),
    stock: id === 'ms-studio2' ? 0 : (popularity < 45 ? 3 : 12),

    images: [`assets/images/products/${id}.webp`]
  };
});


const heroModes = {
  creator: {
    image: "assets/images/banners/hero-creator.png",
    title: "Create without limits.",
    text: "Powerful laptops for design, editing, 3D and creative work.",
    cta: "Explore creator laptops",
    category: "creator"
  },

  gaming: {
    image: "assets/images/banners/hero-gaming.png",
    title: "Ready for every game.",
    text: "Experience high performance, dedicated graphics and smoother gameplay.",
    cta: "Explore gaming laptops",
    category: "gaming"
  },

  business: {
    image: "assets/images/banners/hero-business.png",
    title: "Work smarter, anywhere.",
    text: "Reliable, secure and lightweight laptops built for productivity.",
    cta: "Explore business laptops",
    category: "business"
  },

  student: {
    image: "assets/images/banners/hero-student.png",
    title: "Make every day count.",
    text: "Find affordable, lightweight laptops for learning and everyday tasks.",
    cta: "Explore student laptops",
    category: "student"
  }
};
