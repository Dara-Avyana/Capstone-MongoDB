require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const connectDB = require('./config/db');
const User = require('./models/User');
const Property = require('./models/Property');
const Inquiry = require('./models/Inquiry');

const seedData = async () => {
  try {
    await connectDB();

    await Promise.all([
      User.deleteMany({}),
      Property.deleteMany({}),
      Inquiry.deleteMany({}),
    ]);

    const [landlordHash, tenantHash] = await Promise.all([
      bcrypt.hash('landlord123', 10),
      bcrypt.hash('tenant123', 10),
    ]);

    const [landlord, tenant] = await User.insertMany([
      {
        name: 'Budi Santoso',
        email: 'landlord@househunt.id',
        passwordHash: landlordHash,
        role: 'landlord',
        phone: '081234567890',
        savedProperties: [],
      },
      {
        name: 'Dara Avyana',
        email: 'tenant@househunt.id',
        passwordHash: tenantHash,
        role: 'tenant',
        phone: '082198765432',
        savedProperties: [],
      },
    ]);

    const properties = await Property.insertMany([
      {
        landlordId: landlord._id,
        title: 'Rumah Minimalis Cluster Jababeka Residence',
        description:
          'Hunian 2 lantai siap huni di kawasan strategis Jababeka dengan keamanan 24 jam, cocok untuk pekerja profesional maupun keluarga muda.',
        rentPrice: 42000000,
        billingPeriod: 'yearly',
        location: {
          address: 'Jl. Kasuari Raya No. 12, Jababeka',
          city: 'Cikarang Utara',
          coordinates: { type: 'Point', coordinates: [107.1452, -6.2895] },
          nearbyPlaces: [
            { name: 'President University', distanceKm: 1.4, category: 'Education' },
            { name: 'Stasiun Cikarang', distanceKm: 4.2, category: 'Transport' },
            { name: 'RS Mitra Keluarga Cikarang', distanceKm: 2.1, category: 'Health' },
            { name: 'Living Plaza Jababeka', distanceKm: 1.8, category: 'Market' },
          ],
        },
        spatialDetails: {
          landAreaSqm: 90,
          buildingAreaSqm: 72,
          rooms: [
            {
              roomName: 'Ruang Tamu & Keluarga',
              areaSqm: 20,
              photos: [
                'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80',
                'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=800&q=80',
              ],
              furnishings: ['Sofa 3-Seater', 'Meja Kopi Kayu', 'TV LED 43 Inch', 'AC 1 PK'],
            },
            {
              roomName: 'Kamar Tidur Utama',
              areaSqm: 16,
              photos: ['https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=800&q=80'],
              furnishings: ['Kasur Queen Size', 'Lemari Pakaian 3 Pintu', 'AC 1/2 PK', 'Gorden Blackout'],
            },
            {
              roomName: 'Kamar Tidur Anak',
              areaSqm: 12,
              photos: ['https://images.unsplash.com/photo-1540518614846-7eded433c457?auto=format&fit=crop&w=800&q=80'],
              furnishings: ['Kasur Single', 'Meja Belajar', 'Rak Buku'],
            },
            {
              roomName: 'Dapur & Ruang Makan',
              areaSqm: 12,
              photos: ['https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=800&q=80'],
              furnishings: ['Kitchen Set Atas Bawah', 'Kompor Gas 2 Tungku', 'Kulkas 2 Pintu', 'Meja Makan 4 Kursi'],
            },
          ],
        },
        renovationPolicy: {
          isAllowed: true,
          allowedScope: 'Pengecatan ulang warna netral, pemasangan rak tempel ringan, dan penambahan gorden atau lampu gantung.',
          restrictedActions: 'Dilarang membongkar dinding struktural, mengubah instalasi listrik utama, atau mengganti lantai keramik.',
          costResponsibility: 'Seluruh biaya modifikasi ringan ditanggung penyewa dan wajib dikembalikan ke kondisi awal jika diminta saat masa sewa berakhir.',
        },
        status: 'available',
      },
      {
        landlordId: landlord._id,
        title: 'Townhouse Modern Lippo Cikarang',
        description:
          'Townhouse asri dekat kawasan bisnis dan pusat kuliner Lippo Cikarang. Lingkungan tenang dengan akses tol langsung dan fasilitas clubhouse.',
        rentPrice: 5500000,
        billingPeriod: 'monthly',
        location: {
          address: 'Jl. Thamrin Boulevard Blok B5, Lippo Cikarang',
          city: 'Cikarang Selatan',
          coordinates: { type: 'Point', coordinates: [107.1361, -6.3298] },
          nearbyPlaces: [
            { name: 'Sekolah Pelita Harapan', distanceKm: 1.9, category: 'Education' },
            { name: 'Gerbang Tol Cikarang Barat', distanceKm: 3.5, category: 'Transport' },
            { name: 'Siloam Hospitals Lippo Cikarang', distanceKm: 1.2, category: 'Health' },
            { name: 'Mall Lippo Cikarang', distanceKm: 1.5, category: 'Market' },
          ],
        },
        spatialDetails: {
          landAreaSqm: 105,
          buildingAreaSqm: 92,
          rooms: [
            {
              roomName: 'Ruang Tamu',
              areaSqm: 24,
              photos: [
                'https://images.unsplash.com/photo-1570129477492-45c003edd2be?auto=format&fit=crop&w=800&q=80',
                'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=800&q=80',
              ],
              furnishings: ['Sofa L-Shape', 'Smart TV 50 Inch', 'Karpet Minimalis', 'AC 1.5 PK'],
            },
            {
              roomName: 'Kamar Tidur Utama',
              areaSqm: 18,
              photos: ['https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=800&q=80'],
              furnishings: ['Kasur King Size', 'Walk-in Closet', 'AC 1 PK', 'Water Heater'],
            },
            {
              roomName: 'Ruang Kerja',
              areaSqm: 10,
              photos: ['https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=800&q=80'],
              furnishings: ['Meja Kerja Lebar', 'Kursi Ergonomis', 'Rak Arsip'],
            },
            {
              roomName: 'Dapur Bersih',
              areaSqm: 14,
              photos: ['https://images.unsplash.com/photo-1507089947368-19c1da9775ae?auto=format&fit=crop&w=800&q=80'],
              furnishings: ['Kitchen Island', 'Kompor Induksi', 'Cooker Hood', 'Microwave'],
            },
          ],
        },
        renovationPolicy: {
          isAllowed: false,
          allowedScope: 'Tidak diizinkan melakukan renovasi fisik; hanya penataan ulang furnitur portable.',
          restrictedActions: 'Dilarang mengecat ulang dinding, mengebor tembok keramik/beton, mengganti kunci pintu utama tanpa izin tertulis.',
          costResponsibility: 'Pemeliharaan kerusakan akibat pemakaian normal ditanggung pemilik; kerusakan akibat pelanggaran aturan ditanggung penyewa.',
        },
        status: 'available',
      },
      {
        landlordId: landlord._id,
        title: 'Rumah Industrial Nyaman Summarecon Bekasi',
        description:
          'Rumah bergaya industrial modern dengan pencahayaan alami maksimal di cluster premium Summarecon Bekasi. Akses mudah ke Jakarta Timur via LRT dan Tol.',
        rentPrice: 68000000,
        billingPeriod: 'yearly',
        location: {
          address: 'Jl. Bulevar Ahmad Yani Cluster Emerald No. 8',
          city: 'Bekasi Utara',
          coordinates: { type: 'Point', coordinates: [107.0012, -6.2256] },
          nearbyPlaces: [
            { name: 'BINUS University Bekasi', distanceKm: 1.1, category: 'Education' },
            { name: 'Stasiun Bekasi', distanceKm: 2.8, category: 'Transport' },
            { name: 'RS Mitra Keluarga Bekasi Barat', distanceKm: 3.1, category: 'Health' },
            { name: 'Summarecon Mall Bekasi', distanceKm: 0.9, category: 'Market' },
          ],
        },
        spatialDetails: {
          landAreaSqm: 120,
          buildingAreaSqm: 110,
          rooms: [
            {
              roomName: 'Ruang Keluarga Open-Plan',
              areaSqm: 32,
              photos: [
                'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80',
                'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=800&q=80',
              ],
              furnishings: ['Sofa Kulit Sintetis', 'Credenza Kayu Jati', 'Smart TV 55 Inch', 'AC Cassette 2 PK'],
            },
            {
              roomName: 'Kamar Tidur Utama',
              areaSqm: 20,
              photos: ['https://images.unsplash.com/photo-1540518614846-7eded433c457?auto=format&fit=crop&w=800&q=80'],
              furnishings: ['Kasur King Size', 'Nakas Kembar', 'Lemari Sliding', 'AC 1 PK'],
            },
            {
              roomName: 'Kamar Tidur Tamu',
              areaSqm: 14,
              photos: ['https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=800&q=80'],
              furnishings: ['Kasur Queen Size', 'Lemari 2 Pintu', 'AC 1/2 PK'],
            },
            {
              roomName: 'Dapur & Mini Bar',
              areaSqm: 16,
              photos: ['https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=800&q=80'],
              furnishings: ['Kompor Tanam 2 Tungku', 'Kulkas Side-by-Side', 'Kursi Bar (2 unit)', 'Mesin Cuci Front Load'],
            },
          ],
        },
        renovationPolicy: {
          isAllowed: true,
          allowedScope: 'Diizinkan memasang partisi non-permanen (gypsum ringan/kaca), wallpaper removable, dan bracket TV dengan persetujuan tertulis.',
          restrictedActions: 'Dilarang merubah fasad depan rumah (aturan estate), merobohkan tembok utama, dan menambah bangunan permanen di carport.',
          costResponsibility: 'Biaya pemasangan partisi dan pemulihan saat checkout ditanggung penyewa; perbaikan pipa/atap utama ditanggung pemilik.',
        },
        status: 'available',
      },
      {
        landlordId: landlord._id,
        title: 'Hunian Keluarga Asri Grand Wisata Bekasi',
        description:
          'Rumah 1 lantai luas dengan halaman belakang hijau di Grand Wisata Tambun. Cocok untuk keluarga dengan anak kecil yang mengutamakan kenyamanan dan udara segar.',
        rentPrice: 3800000,
        billingPeriod: 'monthly',
        location: {
          address: 'Jl. Celebration Boulevard Cluster Garden No. 21',
          city: 'Bekasi',
          coordinates: { type: 'Point', coordinates: [107.0436, -6.2852] },
          nearbyPlaces: [
            { name: 'SDN Lambangjaya 02', distanceKm: 1.6, category: 'Education' },
            { name: 'Gerbang Tol Tambun / Grand Wisata', distanceKm: 1.0, category: 'Transport' },
            { name: 'RS Hermina Grand Wisata', distanceKm: 1.3, category: 'Health' },
            { name: 'Farmers Market Grand Wisata', distanceKm: 0.8, category: 'Market' },
          ],
        },
        spatialDetails: {
          landAreaSqm: 112,
          buildingAreaSqm: 65,
          rooms: [
            {
              roomName: 'Ruang Tamu',
              areaSqm: 18,
              photos: [
                'https://plus.unsplash.com/premium_photo-1661883964999-c1bcb57a7357?q=80&w=1128&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
                'https://images.unsplash.com/photo-1618220179428-22790b461013?q=80&w=627&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
              ],
              furnishings: ['Sofa Kain 3-Seater', 'Kipas Angin Plafon', 'Meja TV'],
            },
            {
              roomName: 'Kamar Tidur Utama',
              areaSqm: 15,
              photos: ['https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=800&q=80'],
              furnishings: ['Kasur Queen Size', 'Lemari Kayu', 'AC 1/2 PK'],
            },
            {
              roomName: 'Kamar Tidur 2',
              areaSqm: 12,
              photos: ['https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=800&q=80'],
              furnishings: ['Kasur Single', 'Meja Belajar'],
            },
            {
              roomName: 'Dapur & Taman Belakang',
              areaSqm: 15,
              photos: ['https://images.unsplash.com/photo-1507089947368-19c1da9775ae?auto=format&fit=crop&w=800&q=80'],
              furnishings: ['Meja Dapur Beton', 'Sink Stainless', 'Area Jemur Tertutup'],
            },
          ],
        },
        renovationPolicy: {
          isAllowed: false,
          allowedScope: 'Renovasi bangunan tidak diperbolehkan. Diperbolehkan berkebun di area taman belakang menggunakan pot.',
          restrictedActions: 'Dilarang menebang pohon besar di halaman, mengubah struktur atap/kanopi, serta memaku dinding secara berlebihan.',
          costResponsibility: 'Perawatan struktur dan cat eksterior rutin ditanggung pemilik; kebersihan taman dan utilitas ditanggung penyewa.',
        },
        status: 'available',
      },
      {
        landlordId: landlord._id,
        title: 'Apartemen Studio-Plus Cibatu Cikarang Selatan',
        description:
          'Unit compact namun fungsional di koridor industri Cibatu–Deltamas. Dekat pusat perkantoran dan cocok untuk ekspatriat atau mahasiswa tingkat akhir.',
        rentPrice: 3200000,
        billingPeriod: 'monthly',
        location: {
          address: 'Jl. Orange County Boulevard Tower A Lt. 12',
          city: 'Cikarang Selatan',
          coordinates: { type: 'Point', coordinates: [107.1635, -6.3421] },
          nearbyPlaces: [
            { name: 'ITSB Deltamas', distanceKm: 3.7, category: 'Education' },
            { name: 'Gerbang Tol Cibatu', distanceKm: 1.1, category: 'Transport' },
            { name: 'RS Omni Cikarang', distanceKm: 4.5, category: 'Health' },
            { name: 'AEON Mall Deltamas', distanceKm: 3.2, category: 'Market' },
          ],
        },
        spatialDetails: {
          landAreaSqm: 38,
          buildingAreaSqm: 38,
          rooms: [
            {
              roomName: 'Area Tidur & Ruang Santai',
              areaSqm: 22,
              photos: [
                'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=800&q=80',
                'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=800&q=80',
              ],
              furnishings: ['Kasur Queen Size', 'Sofa Bed', 'Smart TV 40 Inch', 'Lemari Built-in', 'AC 1 PK'],
            },
            {
              roomName: 'Pantry & Area Makan',
              areaSqm: 10,
              photos: ['https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=800&q=80'],
              furnishings: ['Kompor Listrik 1 Tungku', 'Kulkas Mini', 'Dispenser Air', 'Meja Makan Lipat'],
            },
            {
              roomName: 'Kamar Mandi',
              areaSqm: 6,
              photos: [
                'https://images.unsplash.com/photo-1552321554-5fefe8c9ef14?auto=format&fit=crop&w=800&q=80',
                'https://images.unsplash.com/photo-1620626011761-996317b8d101?auto=format&fit=crop&w=800&q=80',
              ],
              furnishings: ['Water Heater Listrik', 'Shower Box Kaca', 'Cermin Kabinet'],
            },
          ],
        },
        renovationPolicy: {
          isAllowed: true,
          allowedScope: 'Modifikasi interior minor diperbolehkan seperti stiker dinding removable, smart lock tambahan (dengan izin pengelola), dan rak organizer tanpa bor berat.',
          restrictedActions: 'Dilarang mengubah jalur sprinkler/detektor asap, membongkar kabinet built-in, dan memasang AC tambahan di luar unit yang tersedia.',
          costResponsibility: 'Penyewa menanggung biaya modifikasi minor serta denda pengelola gedung jika terjadi pelanggaran aturan fitting-out.',
        },
        status: 'available',
      },
    ]);

    console.log(
      `Seeded 1 landlord (${landlord.email} / landlord123), 1 tenant (${tenant.email} / tenant123), and ${properties.length} properties.`
    );

    await mongoose.connection.close();
    process.exit(0);
  } catch (err) {
    console.error(`Seed error: ${err.message}`);
    await mongoose.connection.close();
    process.exit(1);
  }
};

seedData();
