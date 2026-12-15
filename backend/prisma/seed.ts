import "dotenv/config";
import { PrismaClient, type OrderStatus } from "@prisma/client";
import { calculateCancelCompensation, calculateOrderPricing } from "@bantuin/shared";
import { hashPassword } from "../src/lib/auth.js";

const prisma = new PrismaClient();

const IDS = {
  catArt: "11111111-1111-4111-8111-111111111101",
  catTukang: "11111111-1111-4111-8111-111111111102",
  catAngkut: "11111111-1111-4111-8111-111111111103",
  catBersih: "11111111-1111-4111-8111-111111111104",
  catUmkm: "11111111-1111-4111-8111-111111111105",

  custRina: "22222222-2222-4222-8222-222222222201",
  custWarung: "22222222-2222-4222-8222-222222222202",
  custBudi: "22222222-2222-4222-8222-222222222203",
  custTipis: "22222222-2222-4222-8222-222222222204", // Saldo rendah (Negative Case A)
  custBelumKyc: "22222222-2222-4222-8222-222222222205", // Belum KYC (Negative Case KYC)

  wrkSiti: "33333333-3333-4333-8333-333333333301",
  wrkAgus: "33333333-3333-4333-8333-333333333302",
  wrkJoko: "33333333-3333-4333-8333-333333333303",
  wrkDewi: "33333333-3333-4333-8333-333333333304",
  wrkHendra: "33333333-3333-4333-8333-333333333305",
  wrkNingsih: "33333333-3333-4333-8333-333333333306",
  wrkFajar: "33333333-3333-4333-8333-333333333307",
  wrkRizal: "33333333-3333-4333-8333-333333333308", // Belum KYC untuk uji validasi
} as const;

async function main() {
  console.log("[seed] Memulai seeding data deterministik bantu.in...");

  // Bersihkan data transaksi & master agar idempoten saat dijalankan ulang
  await prisma.activityLog.deleteMany();
  await prisma.orderAssignment.deleteMany();
  await prisma.order.deleteMany();
  await prisma.user.deleteMany();
  await prisma.workerCategory.deleteMany();
  await prisma.worker.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.category.deleteMany();

  // 1. Kategori Pekerjaan & Premi Asuransi Mikro
  const categories = [
    {
      id: IDS.catArt,
      slug: "art-harian",
      name: "ART Harian",
      description: "Asisten Rumah Tangga pengganti untuk memasak, mencuci, dan merapikan rumah.",
      insuranceFeePerDay: 5000,
    },
    {
      id: IDS.catTukang,
      slug: "tukang-perbaikan",
      name: "Tukang Perbaikan Ringan",
      description: "Perbaikan pipa, cat dinding, listrik ringan, dan perawatan rumah tangga.",
      insuranceFeePerDay: 8000,
    },
    {
      id: IDS.catAngkut,
      slug: "tenaga-angkut",
      name: "Tenaga Angkut Pindahan",
      description: "Bongkar muat perabot rumah, kos, gudang UMKM, dan logistik acara.",
      insuranceFeePerDay: 8000,
    },
    {
      id: IDS.catBersih,
      slug: "petugas-kebersihan",
      name: "Petugas Kebersihan",
      description: "Deep cleaning rumah, ruko, pasca-renovasi, dan area acara kecil.",
      insuranceFeePerDay: 5000,
    },
    {
      id: IDS.catUmkm,
      slug: "staf-operasional-umkm",
      name: "Staf Operasional UMKM",
      description: "Bantuan jaga booth bazar, kasir, dapur warung, dan packing pesanan.",
      insuranceFeePerDay: 5000,
    },
  ];

  await prisma.category.createMany({ data: categories });
  const catById = new Map<string, (typeof categories)[number]>(
    categories.map((c) => [c.id, c]),
  );

  // 2. Pencari Jasa (Individu & UMKM)
  await prisma.customer.createMany({
    data: [
      {
        id: IDS.custRina,
        name: "Keluarga Ibu Rina",
        type: "INDIVIDUAL",
        area: "Sukolilo, Surabaya",
        phone: "081230001001",
        isKycVerified: true,
        walletBalance: 2500000,
      },
      {
        id: IDS.custWarung,
        name: "Warung Makan Bu Tini (UMKM)",
        type: "UMKM",
        area: "Mulyorejo, Surabaya",
        phone: "081230001002",
        isKycVerified: true,
        walletBalance: 4000000,
      },
      {
        id: IDS.custBudi,
        name: "Kopi Seduh Ruko ITS (UMKM)",
        type: "UMKM",
        area: "Keputih, Surabaya",
        phone: "081230001003",
        isKycVerified: true,
        walletBalance: 3200000,
      },
      {
        id: IDS.custTipis,
        name: "Bapak Dedi (Saldo Minim — Uji Negative)",
        type: "INDIVIDUAL",
        area: "Gubeng, Surabaya",
        phone: "081230001004",
        isKycVerified: true,
        walletBalance: 80000,
      },
      {
        id: IDS.custBelumKyc,
        name: "Toko Baru (Belum KYC — Uji Validasi)",
        type: "UMKM",
        area: "Rungkut, Surabaya",
        phone: "081230001005",
        isKycVerified: false,
        walletBalance: 1500000,
      },
    ],
  });

  // 3. Mitra Pekerja + Keahlian Many-to-Many (WorkerCategory)
  const workersSeed = [
    {
      id: IDS.wrkSiti,
      name: "Siti Aminah",
      area: "Sukolilo, Surabaya",
      phone: "085700002001",
      isKycVerified: true,
      isAvailable: true,
      completedJobsCount: 12,
      walletBalance: 650000,
      skills: [IDS.catArt, IDS.catBersih],
    },
    {
      id: IDS.wrkAgus,
      name: "Agus Santoso",
      area: "Mulyorejo, Surabaya",
      phone: "085700002002",
      isKycVerified: true,
      isAvailable: false, // Sedang bertugas di pesanan aktif
      completedJobsCount: 9,
      walletBalance: 720000,
      skills: [IDS.catTukang, IDS.catAngkut],
    },
    {
      id: IDS.wrkJoko,
      name: "Joko Prasetyo",
      area: "Keputih, Surabaya",
      phone: "085700002003",
      isKycVerified: true,
      isAvailable: true,
      completedJobsCount: 7,
      walletBalance: 480000,
      skills: [IDS.catAngkut, IDS.catUmkm],
    },
    {
      id: IDS.wrkDewi,
      name: "Dewi Lestari",
      area: "Gubeng, Surabaya",
      phone: "085700002004",
      isKycVerified: true,
      isAvailable: false, // Sedang bertugas
      completedJobsCount: 15,
      walletBalance: 900000,
      skills: [IDS.catUmkm, IDS.catArt, IDS.catBersih],
    },
    {
      id: IDS.wrkHendra,
      name: "Hendra Wijaya",
      area: "Rungkut, Surabaya",
      phone: "085700002005",
      isKycVerified: true,
      isAvailable: true,
      completedJobsCount: 6,
      walletBalance: 540000,
      skills: [IDS.catTukang, IDS.catAngkut, IDS.catBersih],
    },
    {
      id: IDS.wrkNingsih,
      name: "Sri Ningsih",
      area: "Sukolilo, Surabaya",
      phone: "085700002006",
      isKycVerified: true,
      isAvailable: true,
      completedJobsCount: 11,
      walletBalance: 520000,
      skills: [IDS.catArt, IDS.catUmkm],
    },
    {
      id: IDS.wrkFajar,
      name: "Fajar Ramadhan",
      area: "Mulyorejo, Surabaya",
      phone: "085700002007",
      isKycVerified: true,
      isAvailable: false, // Sedang dalam pesanan sengketa/berlangsung
      completedJobsCount: 4,
      walletBalance: 300000,
      skills: [IDS.catUmkm, IDS.catAngkut],
    },
    {
      id: IDS.wrkRizal,
      name: "Rizal (Belum KYC — Uji Validasi)",
      area: "Keputih, Surabaya",
      phone: "085700002008",
      isKycVerified: false,
      isAvailable: true,
      completedJobsCount: 0,
      walletBalance: 0,
      skills: [IDS.catAngkut, IDS.catBersih],
    },
  ];

  for (const w of workersSeed) {
    await prisma.worker.create({
      data: {
        id: w.id,
        name: w.name,
        area: w.area,
        phone: w.phone,
        isKycVerified: w.isKycVerified,
        isAvailable: w.isAvailable,
        completedJobsCount: w.completedJobsCount,
        walletBalance: w.walletBalance,
        categories: {
          create: w.skills.map((categoryId) => ({ categoryId })),
        },
      },
    });
  }

  // 4. 14 Pesanan tersebar di seluruh 6 status (minimal 3 halaman pagination pada limit=5)
  interface OrderSeedSpec {
    code: string;
    customerId: string;
    categoryId: string;
    title: string;
    taskScope: string;
    locationArea: string;
    daysOffset: number;
    dailyRate: number;
    durationDays: number;
    workersNeeded: number;
    status: OrderStatus;
    assignedWorkers: string[];
    disputeReason?: string;
    cancelFromConfirmed?: boolean;
  }

  const ordersSpec: OrderSeedSpec[] = [
    // 3 MENUNGGU_MITRA
    {
      code: "BNT-2026-0001",
      customerId: IDS.custWarung,
      categoryId: IDS.catUmkm,
      title: "Bantuan Staf Booth Bazar Kampus Akhir Pekan",
      taskScope: "Menjaga booth minuman, melayani pembeli, dan merapikan stok pukul 08.00–16.00.",
      locationArea: "Sukolilo, Surabaya",
      daysOffset: 2,
      dailyRate: 160000,
      durationDays: 2,
      workersNeeded: 2,
      status: "MENUNGGU_MITRA",
      assignedWorkers: [],
    },
    {
      code: "BNT-2026-0002",
      customerId: IDS.custRina,
      categoryId: IDS.catArt,
      title: "ART Pengganti Sementara Selama Mudik",
      taskScope: "Memasak makan siang sederhana, mencuci piring, dan menyapu lantai 1.",
      locationArea: "Sukolilo, Surabaya",
      daysOffset: 3,
      dailyRate: 140000,
      durationDays: 3,
      workersNeeded: 1,
      status: "MENUNGGU_MITRA",
      assignedWorkers: [],
    },
    {
      code: "BNT-2026-0003",
      customerId: IDS.custBudi,
      categoryId: IDS.catAngkut,
      title: "Angkut Mesin Kopi & Meja Gudang Baru",
      taskScope: "Memindahkan 10 meja kayu dan rak penyimpanan dari ruko lama ke ruko baru.",
      locationArea: "Keputih, Surabaya",
      daysOffset: 4,
      dailyRate: 175000,
      durationDays: 1,
      workersNeeded: 2,
      status: "MENUNGGU_MITRA",
      assignedWorkers: [],
    },
    // 2 TERKONFIRMASI (siap diuji Check-in atau Cancel Kompensasi 20%)
    {
      code: "BNT-2026-0004",
      customerId: IDS.custRina,
      categoryId: IDS.catTukang,
      title: "Perbaikan Keran Dapur & Cat Ulang Teras",
      taskScope: "Mengganti 2 keran bocor dan mengecat ulang tembok teras depan 15 m2.",
      locationArea: "Sukolilo, Surabaya",
      daysOffset: 1,
      dailyRate: 195000,
      durationDays: 2,
      workersNeeded: 1,
      status: "TERKONFIRMASI",
      assignedWorkers: [IDS.wrkAgus],
    },
    {
      code: "BNT-2026-0005",
      customerId: IDS.custWarung,
      categoryId: IDS.catUmkm,
      title: "Staf Tambahan Catering Jumat Berkah",
      taskScope: "Packing 300 kotak nasi dan membantu distribusi di area dapur warung.",
      locationArea: "Mulyorejo, Surabaya",
      daysOffset: 1,
      dailyRate: 145000,
      durationDays: 1,
      workersNeeded: 1,
      status: "TERKONFIRMASI",
      assignedWorkers: [IDS.wrkDewi],
    },
    // 3 BERLANGSUNG (asuransi mikro aktif — siap diuji Complete atau Report SOS)
    {
      code: "BNT-2026-0006",
      customerId: IDS.custBudi,
      categoryId: IDS.catBersih,
      title: "Deep Cleaning Ruko Kopi Sebelum Grand Opening",
      taskScope: "Pembersihan kaca etalase, lantai dapur, kamar mandi, dan area duduk.",
      locationArea: "Keputih, Surabaya",
      daysOffset: 0,
      dailyRate: 135000,
      durationDays: 1,
      workersNeeded: 1,
      status: "BERLANGSUNG",
      assignedWorkers: [IDS.wrkDewi],
    },
    {
      code: "BNT-2026-0007",
      customerId: IDS.custWarung,
      categoryId: IDS.catAngkut,
      title: "Bongkar Muat Stok Sembako Bulanan",
      taskScope: "Menurunkan 40 karung beras & kardus minyak goreng ke gudang belakang.",
      locationArea: "Mulyorejo, Surabaya",
      daysOffset: 0,
      dailyRate: 165000,
      durationDays: 1,
      workersNeeded: 1,
      status: "BERLANGSUNG",
      assignedWorkers: [IDS.wrkAgus],
    },
    {
      code: "BNT-2026-0008",
      customerId: IDS.custRina,
      categoryId: IDS.catUmkm,
      title: "Asisten Persiapan Acara Syukuran Keluarga",
      taskScope: "Menata kursi tamu, membantu penyajian prasmanan, dan beres-beres pasca acara.",
      locationArea: "Sukolilo, Surabaya",
      daysOffset: 0,
      dailyRate: 150000,
      durationDays: 2,
      workersNeeded: 1,
      status: "BERLANGSUNG",
      assignedWorkers: [IDS.wrkFajar],
    },
    // 1 SENGKETA (SOS — siap diuji Resolve Dispute & Negative Case blokir Complete)
    {
      code: "BNT-2026-0009",
      customerId: IDS.custBudi,
      categoryId: IDS.catAngkut,
      title: "Pindahan Gudang Logistik Event Komunitas",
      taskScope: "Angkut tenda lipat dan sound system ringan ke lokasi acara.",
      locationArea: "Keputih, Surabaya",
      daysOffset: 0,
      dailyRate: 170000,
      durationDays: 1,
      workersNeeded: 1,
      status: "SENGKETA",
      assignedWorkers: [IDS.wrkFajar],
      disputeReason: "Pemesan meminta tambahan angkut lemari besi berat di luar kesepakatan lingkup kerja awal.",
    },
    // 3 SELESAI (upah sudah cair — siap diuji Negative Case double complete)
    {
      code: "BNT-2026-0010",
      customerId: IDS.custRina,
      categoryId: IDS.catArt,
      title: "ART Harian Akhir Pekan",
      taskScope: "Membersihkan ruang keluarga, menyetrika pakaian, dan merapikan dapur.",
      locationArea: "Sukolilo, Surabaya",
      daysOffset: -3,
      dailyRate: 130000,
      durationDays: 2,
      workersNeeded: 1,
      status: "SELESAI",
      assignedWorkers: [IDS.wrkSiti],
    },
    {
      code: "BNT-2026-0011",
      customerId: IDS.custWarung,
      categoryId: IDS.catUmkm,
      title: "Staf Operasional Lonjakan Pesanan Akhir Bulan",
      taskScope: "Membantu pencatatan pesanan online dan pengemasan makanan siap antar.",
      locationArea: "Mulyorejo, Surabaya",
      daysOffset: -5,
      dailyRate: 155000,
      durationDays: 3,
      workersNeeded: 2,
      status: "SELESAI",
      assignedWorkers: [IDS.wrkJoko, IDS.wrkNingsih],
    },
    {
      code: "BNT-2026-0012",
      customerId: IDS.custBudi,
      categoryId: IDS.catTukang,
      title: "Pemasangan Rak Dinding & Lampu Gantung",
      taskScope: "Memasang 4 rak kayu dinding dan 3 lampu gantung area kasir.",
      locationArea: "Keputih, Surabaya",
      daysOffset: -7,
      dailyRate: 200000,
      durationDays: 1,
      workersNeeded: 1,
      status: "SELESAI",
      assignedWorkers: [IDS.wrkHendra],
    },
    // 2 DIBATALKAN (1 refund penuh, 1 pembatalan sepihak dengan kompensasi 20%)
    {
      code: "BNT-2026-0013",
      customerId: IDS.custRina,
      categoryId: IDS.catBersih,
      title: "Pembersihan Taman Belakang Rumah",
      taskScope: "Memotong rumput liar dan membersihkan saluran air halaman belakang.",
      locationArea: "Sukolilo, Surabaya",
      daysOffset: -2,
      dailyRate: 120000,
      durationDays: 1,
      workersNeeded: 1,
      status: "DIBATALKAN",
      assignedWorkers: [],
    },
    {
      code: "BNT-2026-0014",
      customerId: IDS.custWarung,
      categoryId: IDS.catAngkut,
      title: "Angkut Peralatan Bazar Mendadak",
      taskScope: "Bongkar muat etalase kaca dan tenda lipat untuk acara pasar malam.",
      locationArea: "Mulyorejo, Surabaya",
      daysOffset: -4,
      dailyRate: 160000,
      durationDays: 1,
      workersNeeded: 1,
      status: "DIBATALKAN",
      assignedWorkers: [IDS.wrkJoko],
      cancelFromConfirmed: true,
    },
  ];

  const baseDate = new Date();
  baseDate.setHours(8, 0, 0, 0);

  for (let i = 0; i < ordersSpec.length; i += 1) {
    const spec = ordersSpec[i];
    const cat = catById.get(spec.categoryId)!;
    const pricing = calculateOrderPricing({
      dailyRate: spec.dailyRate,
      insuranceFeePerDay: cat.insuranceFeePerDay,
      durationDays: spec.durationDays,
      workersNeeded: spec.workersNeeded,
    });

    const workDate = new Date(baseDate.getTime() + spec.daysOffset * 86400000);
    const createdAt = new Date(baseDate.getTime() - (ordersSpec.length - i) * 3600000);

    const cancelCalc = spec.cancelFromConfirmed
      ? calculateCancelCompensation({
          status: "TERKONFIRMASI",
          dailyRateSnapshot: spec.dailyRate,
          escrowAmount: pricing.escrowAmount,
          assignedWorkersCount: spec.assignedWorkers.length,
        })
      : { compensationPerWorker: 0, totalCompensation: 0, refundToCustomer: pricing.escrowAmount };

    const createdOrder = await prisma.order.create({
      data: {
        orderCode: spec.code,
        customerId: spec.customerId,
        categoryId: spec.categoryId,
        title: spec.title,
        taskScope: spec.taskScope,
        locationArea: spec.locationArea,
        workDate,
        durationDays: spec.durationDays,
        workersNeeded: spec.workersNeeded,
        dailyRateSnapshot: spec.dailyRate,
        insuranceFeeSnapshot: cat.insuranceFeePerDay,
        wageSubtotal: pricing.wageSubtotal,
        insuranceTotal: pricing.insuranceTotal,
        escrowAmount: pricing.escrowAmount,
        cancelCompensation: cancelCalc.totalCompensation,
        disputeReason: spec.disputeReason ?? null,
        status: spec.status,
        createdAt,
      },
    });

    for (let idx = 0; idx < spec.assignedWorkers.length; idx += 1) {
      const workerId = spec.assignedWorkers[idx];
      const policyCode = `POL-${spec.code}-${String(idx + 1).padStart(2, "0")}`;

      const assignmentStatus =
        spec.status === "TERKONFIRMASI"
          ? "ASSIGNED"
          : spec.status === "BERLANGSUNG" || spec.status === "SENGKETA"
            ? "CHECKED_IN"
            : spec.status === "SELESAI"
              ? "CHECKED_OUT"
              : "CANCELLED";

      const payoutAmount =
        spec.status === "SELESAI"
          ? pricing.payoutPerWorker
          : spec.cancelFromConfirmed
            ? cancelCalc.compensationPerWorker
            : 0;

      await prisma.orderAssignment.create({
        data: {
          orderId: createdOrder.id,
          workerId,
          status: assignmentStatus,
          insurancePolicyCode:
            assignmentStatus === "CHECKED_IN" || assignmentStatus === "CHECKED_OUT"
              ? policyCode
              : null,
          insuranceActive: assignmentStatus === "CHECKED_IN",
          checkedInAt:
            assignmentStatus === "CHECKED_IN" || assignmentStatus === "CHECKED_OUT"
              ? workDate
              : null,
          checkedOutAt:
            assignmentStatus === "CHECKED_OUT"
              ? new Date(workDate.getTime() + spec.durationDays * 8 * 3600000)
              : null,
          payoutAmount,
        },
      });
    }

    // Tulis riwayat ActivityLog kronologis
    await prisma.activityLog.create({
      data: {
        orderId: createdOrder.id,
        action: "ORDER_CREATED",
        fromStatus: null,
        toStatus: "MENUNGGU_MITRA",
        actorRole: "CUSTOMER",
        note: `Pesanan ${spec.code} dibuat. Dana escrow Rp ${pricing.escrowAmount.toLocaleString("id-ID")} ditahan.`,
        createdAt,
      },
    });

    if (spec.status !== "MENUNGGU_MITRA") {
      if (spec.status === "DIBATALKAN" && !spec.cancelFromConfirmed) {
        await prisma.activityLog.create({
          data: {
            orderId: createdOrder.id,
            action: "ORDER_CANCELLED",
            fromStatus: "MENUNGGU_MITRA",
            toStatus: "DIBATALKAN",
            actorRole: "CUSTOMER",
            note: `Pesanan dibatalkan sebelum mendapat mitra. Refund 100% (Rp ${pricing.escrowAmount.toLocaleString("id-ID")}) dikembalikan.`,
            createdAt: new Date(createdAt.getTime() + 1800000),
          },
        });
      } else {
        await prisma.activityLog.create({
          data: {
            orderId: createdOrder.id,
            action: "ORDER_CONFIRMED",
            fromStatus: "MENUNGGU_MITRA",
            toStatus: "TERKONFIRMASI",
            actorRole: "ADMIN",
            note: `Kuota ${spec.workersNeeded} mitra terpenuhi. Pesanan terkonfirmasi.`,
            createdAt: new Date(createdAt.getTime() + 1800000),
          },
        });
      }
    }

    if (spec.cancelFromConfirmed) {
      await prisma.activityLog.create({
        data: {
          orderId: createdOrder.id,
          action: "ORDER_CANCELLED",
          fromStatus: "TERKONFIRMASI",
          toStatus: "DIBATALKAN",
          actorRole: "CUSTOMER",
          note: `Pembatalan sepihak. Kompensasi ongkos jalan Rp ${cancelCalc.totalCompensation.toLocaleString("id-ID")} cair ke mitra, sisa Rp ${cancelCalc.refundToCustomer.toLocaleString("id-ID")} dikembalikan ke pemesan.`,
          createdAt: new Date(createdAt.getTime() + 3600000),
        },
      });
    }

    if (spec.status === "BERLANGSUNG" || spec.status === "SENGKETA" || spec.status === "SELESAI") {
      await prisma.activityLog.create({
        data: {
          orderId: createdOrder.id,
          action: "WORK_CHECKED_IN",
          fromStatus: "TERKONFIRMASI",
          toStatus: "BERLANGSUNG",
          actorRole: "WORKER",
          note: "Mitra berhasil check-in. Polis asuransi kecelakaan kerja mikro aktif.",
          createdAt: new Date(createdAt.getTime() + 3600000),
        },
      });
    }

    if (spec.status === "SENGKETA") {
      await prisma.activityLog.create({
        data: {
          orderId: createdOrder.id,
          action: "SOS_REPORTED",
          fromStatus: "BERLANGSUNG",
          toStatus: "SENGKETA",
          actorRole: "WORKER",
          note: `Laporan SOS aktif: ${spec.disputeReason}`,
          createdAt: new Date(createdAt.getTime() + 5400000),
        },
      });
    }

    if (spec.status === "SELESAI") {
      await prisma.activityLog.create({
        data: {
          orderId: createdOrder.id,
          action: "ORDER_COMPLETED",
          fromStatus: "BERLANGSUNG",
          toStatus: "SELESAI",
          actorRole: "CUSTOMER",
          note: `Pekerjaan selesai. Upah Rp ${pricing.wageSubtotal.toLocaleString("id-ID")} cair dari escrow ke dompet mitra.`,
          createdAt: new Date(createdAt.getTime() + 7200000),
        },
      });
    }
  }

  // 5. Akun Login Demo Deterministik (Pencari Jasa, Mitra Pekerja, Admin / Mediator)
  const demoPasswordHash = hashPassword("demo123");
  const adminPasswordHash = hashPassword("admin123");

  await prisma.user.createMany({
    data: [
      {
        id: "44444444-4444-4444-8444-444444444401",
        email: "rina@bantu.in",
        passwordHash: demoPasswordHash,
        name: "Keluarga Ibu Rina",
        role: "CUSTOMER",
        customerId: IDS.custRina,
      },
      {
        id: "44444444-4444-4444-8444-444444444402",
        email: "warung@bantu.in",
        passwordHash: demoPasswordHash,
        name: "Warung Makan Bu Tini (UMKM)",
        role: "CUSTOMER",
        customerId: IDS.custWarung,
      },
      {
        id: "44444444-4444-4444-8444-444444444403",
        email: "kopi@bantu.in",
        passwordHash: demoPasswordHash,
        name: "Kopi Seduh Ruko ITS (UMKM)",
        role: "CUSTOMER",
        customerId: IDS.custBudi,
      },
      {
        id: "44444444-4444-4444-8444-444444444404",
        email: "dedi@bantu.in",
        passwordHash: demoPasswordHash,
        name: "Bapak Dedi (Saldo Minim)",
        role: "CUSTOMER",
        customerId: IDS.custTipis,
      },
      {
        id: "44444444-4444-4444-8444-444444444405",
        email: "tokobaru@bantu.in",
        passwordHash: demoPasswordHash,
        name: "Toko Baru (Belum KYC)",
        role: "CUSTOMER",
        customerId: IDS.custBelumKyc,
      },
      {
        id: "44444444-4444-4444-8444-444444444411",
        email: "siti@bantu.in",
        passwordHash: demoPasswordHash,
        name: "Siti Aminah",
        role: "WORKER",
        workerId: IDS.wrkSiti,
      },
      {
        id: "44444444-4444-4444-8444-444444444412",
        email: "agus@bantu.in",
        passwordHash: demoPasswordHash,
        name: "Agus Santoso",
        role: "WORKER",
        workerId: IDS.wrkAgus,
      },
      {
        id: "44444444-4444-4444-8444-444444444413",
        email: "joko@bantu.in",
        passwordHash: demoPasswordHash,
        name: "Joko Prasetyo",
        role: "WORKER",
        workerId: IDS.wrkJoko,
      },
      {
        id: "44444444-4444-4444-8444-444444444414",
        email: "dewi@bantu.in",
        passwordHash: demoPasswordHash,
        name: "Dewi Lestari",
        role: "WORKER",
        workerId: IDS.wrkDewi,
      },
      {
        id: "44444444-4444-4444-8444-444444444415",
        email: "hendra@bantu.in",
        passwordHash: demoPasswordHash,
        name: "Hendra Wijaya",
        role: "WORKER",
        workerId: IDS.wrkHendra,
      },
      {
        id: "44444444-4444-4444-8444-444444444416",
        email: "ningsih@bantu.in",
        passwordHash: demoPasswordHash,
        name: "Sri Ningsih",
        role: "WORKER",
        workerId: IDS.wrkNingsih,
      },
      {
        id: "44444444-4444-4444-8444-444444444417",
        email: "fajar@bantu.in",
        passwordHash: demoPasswordHash,
        name: "Fajar Ramadhan",
        role: "WORKER",
        workerId: IDS.wrkFajar,
      },
      {
        id: "44444444-4444-4444-8444-444444444418",
        email: "rizal@bantu.in",
        passwordHash: demoPasswordHash,
        name: "Rizal (Belum KYC)",
        role: "WORKER",
        workerId: IDS.wrkRizal,
      },
      {
        id: "44444444-4444-4444-8444-444444444499",
        email: "admin@bantu.in",
        passwordHash: adminPasswordHash,
        name: "Admin Operasional bantu.in",
        role: "ADMIN",
      },
    ],
  });

  console.log(
    "[seed] Selesai: 5 kategori, 5 pemesan, 8 mitra (M:N), 14 pesanan lintas 6 status, dan 14 akun login demo.",
  );
}

main()
  .catch((error) => {
    console.error("[seed] Gagal seeding:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
