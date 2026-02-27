// 🎮 لعبة إدارة المدينة الذكية - المستوى الثاني
// Smart City Management Game - Level 2

let scene, camera, renderer, controls;
let buildingMeshes = [];
const loader = new THREE.GLTFLoader();

// متغيرات التحكم بالحركة
const keys = {};
const playerVelocity = new THREE.Vector3();
const playerSpeed = 0.12;
let playerY = 1.6;
const playerRadius = 0.8;

// نظام المهام والمستويات
let currentLevel = null;
let missionSystem = {
    missions: [],
    completed: 0,
    total: 0
};

// 🎯 نظام الـ Popup التفاعلي
let popupSystem = {
    isActive: false,
    currentBuilding: null,
    hasAnswered: {}
};

// 🧭 نظام الإرشاد الذكي للمهمات
let guidanceSystem = {
    arrowMesh: null,
    targetBuilding: null,
    currentDistance: 0,
    proximityThreshold: 50,  // بداية إظهار التنبيه (متر)
    activationDistance: 30,  // تفعيل popup (متر)
    popupTriggered: false,   // منع تفعيل popup متعدد
    arrowColor: 0x00FF00,   // أخضر للإرشاد الطبيعي
    closingColor: 0xFFD700  // ذهبي عند الاقتراب
};

// 📊 نظام مؤشرات المدينة الذكية
let indicatorSystem = {
    sustainability: 0,    // الاستدامة (0-100)
    happiness: 0,         // سعادة السكان (0-100)
    efficiency: 0,        // كفاءة المدينة (0-100)
    
    // نسب التأثير لكل قرار
    impacts: {
        "مركز الطاقة ⚡": {
            sustainability: 30,
            happiness: 10,
            efficiency: 15
        },
        "المستشفى 🏥": {
            sustainability: 5,
            happiness: 35,
            efficiency: 15
        },
        "محطة المترو 🚇": {
            sustainability: 25,
            happiness: 20,
            efficiency: 30
        },
        "المكتبة 📚": {
            sustainability: 0,
            happiness: 25,
            efficiency: 25
        }
    }
};

// 🚆 نظام القطار الذكي
let trainSystem = {
    model: null,
    path: null,
    progress: 0,           // 0-1 موضع على المسار
    speed: 0.0008,        // سرعة الحركة
    isMoving: false,       // هل القطار يتحرك
    isBusy: false,         // هل اللاعب راكب القطار
    hasRidden: false,      // هل ركب اللاعب القطار مسبقاً
    stationPosition: 0.0,  // موضع المحطة على المسار
    stations: [
        { name: "محطة السكة الحديدية 🚂", x: -260, z: -100, progress: 0.0 }
    ],
    currentStation: 0
};

// 🛤️ نظام المسار
let pathSystem = {
    waypoints: [
        new THREE.Vector3(-260, 0.5, -100),   // محطة السكة
        new THREE.Vector3(-100, 0.5, -100),   // محطة المترو
        new THREE.Vector3(80, 0.5, -80),      // منعطف شرقي
        new THREE.Vector3(120, 0.5, 20),      // منعطف شمالي شرقي
        new THREE.Vector3(100, 0.5, 120),     // شمال شرقي
        new THREE.Vector3(0, 0.5, 140),       // شمال
        new THREE.Vector3(-100, 0.5, 120),    // شمال غربي
        new THREE.Vector3(-140, 0.5, 60),     // غربي
        new THREE.Vector3(-160, 0.5, -20),    // محطة المعلومات
        new THREE.Vector3(-200, 0.5, -80),    // منعطف جنوبي غربي
        new THREE.Vector3(-260, 0.5, -100)    // عودة للمحطة
    ],
    curve: null,
    trackSegments: []  // لتخزين أجزاء السكة
};

// 📍 بيانات المباني - تخطيط المدينة الذكية
// مركز الطاقة ⚡ والمستشفى 🏥 وحطة المترو 🚇 والمكتبة 📚
const myCityData = [
    // المباني الرئيسية للمستوى الثاني
    { name: "مركز الطاقة ⚡", x: -260, z: -260, model: "building-a.glb", scale: 5, category: "energy" },
    { name: "المستشفى 🏥", x: -180, z: -260, model: "building-b.glb", scale: 5, category: "emergency" },
    { name: "محطة المترو 🚇", x: -100, z: -260, model: "building-c.glb", scale: 5, category: "transport" },
    { name: "المكتبة 📚", x: -20, z: -260, model: "building-i.glb", scale: 5, category: "digital" },
    
    // مباني مساندة للمدينة
    { name: "مركز التسوق 🛍️", x: -260, z: -180, model: "building-e.glb", scale: 5 },
    { name: "مركز الفنون 🎨", x: -180, z: -180, model: "building-f.glb", scale: 5 },
    { name: "مركز الشرطة 🚔", x: -100, z: -180, model: "building-g.glb", scale: 5 },
    { name: "مركز الصحة 🏥", x: -20, z: -180, model: "building-j.glb", scale: 5 },
    
    // الطبقة الثالثة من المباني
    { name: "محطة السكة الحديدية 🚂", x: -260, z: -100, model: "building-d.glb", scale: 5 },
    { name: "مركز الابتكار 💡", x: -180, z: -100, model: "building-k.glb", scale: 5 },
    { name: "حديقة المدينة 🌳", x: -100, z: -100, model: "building-h.glb", scale: 4 },
    { name: "المتحف 🏛️", x: -20, z: -100, model: "building-l.glb", scale: 5 },
    
    // الطبقة الرابعة
    { name: "مركز المعلومات 📱", x: -260, z: -20, model: "building-m.glb", scale: 5 },
    { name: "المقر الرئيسي 🏰", x: -180, z: -20, model: "building-n.glb", scale: 5 },
    { name: "محطة الكهرباء الرئيسية 🔌", x: -100, z: -20, model: "building-skyscraper-e.glb", scale: 5 },
    { name: "مصنع التكنولوجيا 🤖", x: -20, z: -20, model: "building-a.glb", scale: 5 },
    
    // الأبراج السكنية الحديثة
    { name: "البرج السكني الذكي 1 🏢", x: 60, z: -260, model: "building-skyscraper-a.glb", scale: 5 },
    { name: "البرج السكني الذكي 2 🏢", x: 60, z: -180, model: "building-skyscraper-b.glb", scale: 5 },
    { name: "البرج السكني الذكي 3 🏢", x: 60, z: -100, model: "building-skyscraper-c.glb", scale: 5 },
    { name: "برج المستقبل 🌌", x: 60, z: -20, model: "building-skyscraper-d.glb", scale: 5 }
];

// 🌳 نماذج الطبيعة والزينة
const treeModels = [
    "tree_oak.glb", "tree_palm.glb", "tree_default.glb",
    "tree_detailed.glb", "tree_tall.glb", "tree_fat.glb", "tree_simple.glb",
    "tree_small.glb", "tree_thin.glb", "tree_palmTall.glb", "tree_palmShort.glb"
];

const rockModels = [
    "rock_largeA.glb", "rock_largeB.glb", "rock_largeC.glb", "rock_largeD.glb", 
    "rock_largeE.glb", "rock_largeF.glb", "rock_smallA.glb", "rock_smallB.glb",
    "rock_smallC.glb", "rock_smallD.glb", "rock_smallE.glb", "rock_smallF.glb"
];

const decorModels = [
    "plant_bushLarge.glb", "plant_bush.glb", "plant_bushSmall.glb",
    "flower_redA.glb", "flower_redB.glb", "flower_redC.glb",
    "flower_yellowA.glb", "flower_yellowB.glb", "flower_yellowC.glb"
];

// ✅ التحقق من أن الموقع ليس على طريق
function isNotOnStreet(x, z) {
    const streetSpacing = 80;
    const streetWidth = 15;
    
    // فحص الطرق الرأسية (الشمالية - الجنوبية)
    for (let streetX = -400; streetX <= 400; streetX += streetSpacing) {
        if (Math.abs(x - streetX) < streetWidth) return false;
    }
    
    // فحص الطرق الأفقية (الشرقية - الغربية)
    for (let streetZ = -400; streetZ <= 400; streetZ += streetSpacing) {
        if (Math.abs(z - streetZ) < streetWidth) return false;
    }
    
    return true;
}

let natureItems = [];

// 🌿 حديقة المدينة الخضراء - ملء الوسط بالطبيعة
const gardenCenterX = 0;
const gardenCenterZ = 0;
const gardenRadius = 70;
const gardenSpacing = 10;

for (let gx = -gardenRadius; gx <= gardenRadius; gx += gardenSpacing) {
    for (let gz = -gardenRadius; gz <= gardenRadius; gz += gardenSpacing) {
        const x = gardenCenterX + gx;
        const z = gardenCenterZ + gz;
        
        const distToCenter = Math.sqrt(x * x + z * z);
        
        if (distToCenter < gardenRadius && distToCenter > 6 && isNotOnStreet(x, z)) {
            const rand = Math.random();
            let model;
            let type = 'plant';
            
            if (rand < 0.35) {
                model = treeModels[Math.floor(Math.random() * treeModels.length)];
                type = 'tree';
            } else if (rand < 0.75) {
                model = decorModels[Math.floor(Math.random() * decorModels.length)];
                type = 'plant';
            } else {
                model = rockModels[Math.floor(Math.random() * rockModels.length)];
                type = 'rock';
            }
            
            const scale = 2.5 + Math.random() * 2.8;
            natureItems.push({ 
                x, z, model, scale, 
                rotation: Math.random() * Math.PI * 2,
                type: type,
                groundLevel: true
            });
        }
    }
}

// 🌳 عناصر طبيعية حول المباني الرئيسية
const mainBuildingIndices = [0, 1, 2, 3]; // الأربعة مباني رئيسية للمستوى الثاني

mainBuildingIndices.forEach((idx) => {
    const building = myCityData[idx];
    
    for (let i = 0; i < 2; i++) {
        let x, z, attempts = 0;
        let validPosition = false;
        
        while (!validPosition && attempts < 10) {
            const angle = (Math.PI * 2 / 2) * i + Math.random() * 1.2;
            const distance = 40 + Math.random() * 20;
            
            x = building.x + Math.cos(angle) * distance;
            z = building.z + Math.sin(angle) * distance;
            
            if (Math.abs(x) < 360 && Math.abs(z) < 360 && isNotOnStreet(x, z)) {
                validPosition = true;
            }
            attempts++;
        }
        
        if (validPosition) {
            const rand = Math.random();
            let model;
            if (rand < 0.35) {
                model = treeModels[Math.floor(Math.random() * treeModels.length)];
            } else if (rand < 0.75) {
                model = decorModels[Math.floor(Math.random() * decorModels.length)];
            } else {
                model = rockModels[Math.floor(Math.random() * rockModels.length)];
            }
            
            const scale = 2.8 + Math.random() * 2.4;
            natureItems.push({ 
                x, z, model, scale, 
                rotation: Math.random() * Math.PI * 2,
                type: model.includes('tree') ? 'tree' : model.includes('rock') ? 'rock' : 'plant',
                groundLevel: true
            });
        }
    }
});

// 📋 تحميل بيانات المستوى الثاني
function loadLevelData() {
    currentLevel = { 
        title: "إدارة الخدمات الذكية 🏙️⚡", 
        desc: "أدِر الطاقة والطوارئ والنقل والخدمات الرقمية لتحسين جودة الحياة",
        missions: [
            { id: 1, text: "استكشف مركز الطاقة الذكي واعرف أنظمته ⚡", completed: false, icon: "🔌", building: "مركز الطاقة ⚡" },
            { id: 2, text: "تفقد المستشفى الذكي لنظام الطوارئ 🏥", completed: false, icon: "🚑", building: "المستشفى 🏥" },
            { id: 3, text: "ركب القطار الذكي ودُر بالمدينة 🚆", completed: false, icon: "🚆", building: "محطة السكة الحديدية 🚂", isTrain: true },
            { id: 4, text: "زيارة المكتبة الرقمية والخدمات الإلكترونية 📚", completed: false, icon: "💻", building: "المكتبة 📚" }
        ],
        missionDetails: {
            1: {
                icon: "⚡",
                title: "مركز الطاقة الذكي",
                description: "تعرف على أنظمة الطاقة المتجددة والذكية. يستخدم مركز الطاقة الذكي تقنيات متطورة لتوليد الكهرباء من الطاقة الشمسية والرياح، مما يساهم في تقليل الانبعاثات الكربونية وحماية البيئة.",
                videoUrl: "مركز الطاقه .mp4",
                benefits: [
                    "توفير الطاقة النظيفة للمدينة",
                    "تقليل تكاليف الكهرباء بنسبة 40%",
                    "تقليل الانبعاثات الكربونية",
                    "دعم الاستدامة البيئية"
                ]
            },
            2: {
                icon: "🏥",
                title: "المستشفى الذكي",
                description: "تعرف على أنظمة الرعاية الصحية الذكية. يوفر المستشفى الخدمات الطبية المتقدمة باستخدام الذكاء الاصطناعي والروبوتات الطبية، مما يحسن سرعة التشخيص والعلاج.",
                videoUrl: "الطبي.mp4",
                benefits: [
                    "تشخيص أسرع وأدق باستخدام الذكاء الاصطناعي",
                    "تحسين جودة الرعاية الصحية",
                    "تقليل فترات الانتظار",
                    "زيادة سعادة المرضى والموظفين"
                ]
            },
            3: {
                icon: "🚆",
                title: "نظام النقل الذكي",
                description: "اكتشف نظام القطار المتطور والمستدام. يستخدم القطار الذكي تقنيات متطورة للملاحة والأمان، ويعمل بالطاقة النظيفة مما يقلل الاختناقات المرورية.",
                videoUrl: "قطر.mp4",
                benefits: [
                    "تقليل الاختناقات المرورية",
                    "نقل أعداد كبيرة من الركاب بكفاءة",
                    "استخدام الطاقة النظيفة",
                    "تحسين كفاءة النقل العام"
                ]
            },
            4: {
                icon: "📚",
                title: "المكتبة الرقمية",
                description: "تعرف على خدمات المكتبة الرقمية والتعليم الإلكتروني. توفر المكتبة ملايين الكتب والمراجع الرقمية والدورات التعليمية المجانية، مما يسهل الوصول للمعرفة للجميع.",
                videoUrl: "رقميه خدمات.mp4",
                benefits: [
                    "الوصول لملايين الكتب الرقمية",
                    "دورات تعليمية مجانية للجميع",
                    "تحسين الإلمام الثقافي والعلمي",
                    "دعم التعليم المستمر مدى الحياة"
                ]
            }
        },
        buildingInteractions: {
            "مركز الطاقة ⚡": {
                icon: "⚡",
                title: "مركز الطاقة الذكي",
                question: "هل تريد تفعيل الطاقة الشمسية لتوليد الكهرباء النظيفة؟",
                yesResult: "ممتاز! ☀️ لقد فعّلت الطاقة الشمسية وساهمت في الطاقة النظيفة!",
                noResult: "حسناً، يمكنك محاولة مرة أخرى لاحقاً.",
                missionId: 1
            },
            "المستشفى 🏥": {
                icon: "🏥",
                title: "المستشفى الذكي",
                question: "هل تريد تفعيل نظام الطوارئ الذكي؟",
                yesResult: "رائع! 🚑 لقد فعّلت نظام الطوارئ وساهمت في إنقاذ الأرواح!",
                noResult: "فهمت، يمكنك التفكير في ذلك مرة أخرى.",
                missionId: 2
            },
            "محطة المترو 🚇": {
                icon: "🚇",
                title: "محطة النقل الذكي",
                question: "هل تريد تفعيل النقل الذكي المستدام؟",
                yesResult: "ممتاز! 🌍 لقد فعّلت النقل الذكي وقللت الاختناقات المرورية!",
                noResult: "لا بأس، يمكن تجربة ذلك لاحقاً.",
                missionId: 3
            },
            "المكتبة 📚": {
                icon: "📚",
                title: "المكتبة الرقمية",
                question: "هل تريد تفعيل الخدمات الرقمية للمكتبة؟",
                yesResult: "رائع! 💻 لقد فعّلت الخدمات الرقمية وساهمت في التعليم الذكي!",
                noResult: "لا مشكلة، يمكنك العودة لاحقاً.",
                missionId: 4
            }
        }
    };
    
    document.getElementById('level-title').textContent = currentLevel.title;
    document.getElementById('level-desc').textContent = currentLevel.desc;
    
    missionSystem.missions = currentLevel.missions;
    missionSystem.total = currentLevel.missions.length;
    missionSystem.completed = 0;
    
    updateMissionsDisplay();
    
    // 🚆 تهيئة نظام القطار
    initTrain();
}

// 🔄 نظام تخزين مؤقت للنماذج (Caching)
const modelCache = {
    trains: {},
    rails: {},
    load: function(loader, path, key, cacheObj, callback) {
        if (cacheObj[key]) {
            // إذا كان النموذج محفوظاً، استخدمه مباشرة
            callback(cacheObj[key].clone());
        } else {
            // تحميل النموذج وحفظه
            loader.load(path, (object) => {
                cacheObj[key] = object;
                callback(object.clone());
            });
        }
    }
};

// 🚆 تهيئة القطار والمسار
function initTrain() {
    console.log('🚆 تهيئة نظام القطار...');
    
    // إنشاء المسار المنحني
    pathSystem.curve = new THREE.CatmullRomCurve3(
        pathSystem.waypoints,
        true  // closed = true (مسار مغلق)
    );
    
    // 🚂 اختيار نوع القطار من الخيارات المتاحة
    const trainOptions = [
        { name: 'train-diesel-a', mtl: 'train-diesel-a.mtl' },
        { name: 'train-diesel-b', mtl: 'train-diesel-b.mtl' },
        { name: 'train-diesel-c', mtl: 'train-diesel-c.mtl' },
        { name: 'train-electric-bullet-a', mtl: 'train-electric-bullet-a.mtl' },
        { name: 'train-electric-city-a', mtl: 'train-electric-city-a.mtl' },
        { name: 'train-electric-double-a', mtl: 'train-electric-double-a.mtl' },
        { name: 'train-electric-subway-a', mtl: 'train-electric-subway-a.mtl' }
    ];
    
    const selectedTrain = trainOptions[Math.floor(Math.random() * trainOptions.length)];
    const basePath = 'kenney_train-kit/Models/OBJ format/';
    
    // تحميل مواد القطار أولاً
    const mtlLoader = new THREE.MTLLoader();
    const objLoader = new THREE.OBJLoader();
    
    mtlLoader.load(basePath + selectedTrain.mtl, (materials) => {
        materials.preload();
        objLoader.setMaterials(materials);
        
        objLoader.load(basePath + selectedTrain.name + '.obj', (object) => {
            trainSystem.model = object;
            trainSystem.model.scale.set(0.9, 0.9, 0.9);  // حجم محسّن
            trainSystem.model.castShadow = true;
            trainSystem.model.receiveShadow = true;
            
            trainSystem.model.traverse(n => {
                if (n.isMesh) {
                    n.castShadow = true;
                    n.receiveShadow = true;
                }
            });
            
            const startPoint = pathSystem.curve.getPoint(0);
            trainSystem.model.position.copy(startPoint);
            trainSystem.model.position.y = 0.8;  // على السكة مباشرة
            
            // إضافة عربات القطار
            addTrainCars(trainSystem.model);
            
            scene.add(trainSystem.model);
            
            console.log('✅ تم تحميل موديل القطار:', selectedTrain.name);
            loadRailroad();
            
        }, undefined, (error) => {
            console.error('❌ خطأ في تحميل نموذج القطار:', error);
            createFallbackTrain();
        });
    }, undefined, (error) => {
        console.error('❌ خطأ في تحميل مواد القطار:', error);
        createFallbackTrain();
    });
}

// 🚂 إضافة عربات القطار
function addTrainCars(trainModel) {
    const basePath = 'kenney_train-kit/Models/OBJ format/';
    const objLoader = new THREE.OBJLoader();
    const mtlLoader = new THREE.MTLLoader();
    
    const carriageTypes = [
        { name: 'train-carriage-box', mtl: 'train-carriage-box.mtl' },
        { name: 'train-carriage-coal', mtl: 'train-carriage-coal.mtl' },
        { name: 'train-carriage-flatbed', mtl: 'train-carriage-flatbed.mtl' },
        { name: 'train-carriage-tank', mtl: 'train-carriage-tank.mtl' }
    ];
    
    // إضافة 3 عربات خلف القطار
    for (let i = 0; i < 3; i++) {
        const carriage = carriageTypes[i % carriageTypes.length];
        
        mtlLoader.load(basePath + carriage.mtl, (materials) => {
            materials.preload();
            objLoader.setMaterials(materials);
            
            objLoader.load(basePath + carriage.name + '.obj', (object) => {
                object.scale.set(0.9, 0.9, 0.9);  // حجم محسّن
                object.position.z = (i + 1) * 3.5;  // مسافة محسّنة بين العربات
                object.castShadow = true;
                object.receiveShadow = true;
                
                trainModel.add(object);
                console.log('✅ تم إضافة عربة القطار:', carriage.name);
            }, undefined, (err) => {
                console.warn('⚠️ خطأ في تحميل عربة القطار:', carriage.name);
            });
        }, undefined, (err) => {
            console.warn('⚠️ خطأ في تحميل مواد العربة:', carriage.mtl);
        });
    }
}

// 🛤️ تحميل السكة الحديدية من حزمة Kenney
function loadRailroad() {
    const objLoader = new THREE.OBJLoader();
    const mtlLoader = new THREE.MTLLoader();
    
    // عدد أجزاء السكة
    const segments = 80;  // مزيد من الأجزاء لسلاسة أفضل
    const segmentLength = 1 / segments;
    
    // تنويع أنواع السكات المختلفة
    const railTypes = [
        { name: 'railroad-straight', mtl: 'railroad-straight.mtl' },
        { name: 'railroad-curve', mtl: 'railroad-curve.mtl' },
        { name: 'railroad-straight-bump-up', mtl: 'railroad-straight-bump-up.mtl' },
        { name: 'railroad-straight-bump-down', mtl: 'railroad-straight-bump-down.mtl' },
        { name: 'railroad-straight-bend-large', mtl: 'railroad-straight-bend-large.mtl' },
        { name: 'railroad-rail-straight', mtl: 'railroad-rail-straight.mtl' },
        { name: 'railroad-rail-curve', mtl: 'railroad-rail-curve.mtl' }
    ];
    
    for (let i = 0; i < segments; i++) {
        const progress = i * segmentLength;
        const point = pathSystem.curve.getPoint(progress);
        const tangent = pathSystem.curve.getTangent(progress).normalize();
        
        // اختيار نوع السكة بناءً على الموضع
        const railIndex = Math.floor(i / (segments / railTypes.length));
        const railType = railTypes[railIndex % railTypes.length];
        const basePath = 'kenney_train-kit/Models/OBJ format/';
        
        mtlLoader.load(basePath + railType.mtl, (materials) => {
            materials.preload();
            
            objLoader.setMaterials(materials);
            objLoader.load(basePath + railType.name + '.obj', (object) => {
                const rail = object;
                rail.position.copy(point);
                rail.position.y = 0.15;  // على الأرض مباشرة
                
                // توجيه السكة نحو الاتجاه
                const rotation = Math.atan2(tangent.x, tangent.z);
                rail.rotation.y = rotation;
                
                rail.scale.set(0.75, 0.75, 0.75);  // حجم محسّن
                rail.traverse(n => {
                    if (n.isMesh) {
                        n.receiveShadow = true;
                        n.castShadow = false;  // تقليل الظلال للأداء
                    }
                });
                
                scene.add(rail);
                pathSystem.trackSegments.push(rail);
                
            }, undefined, (err) => {
                console.warn('⚠️ خطأ في تحميل جزء السكة:', railType.name);
            });
        }, undefined, (err) => {
            console.warn('⚠️ خطأ في تحميل مواد السكة:', railType.mtl);
        });
    }
    
    console.log('🛤️ تم بدء تحميل السكة الحديدية من حزمة Kenney (' + segments + ' جزء)...');
}

// 🚂 إنشاء قطار بديل في حالة الفشل
function createFallbackTrain() {
    const trainGeometry = new THREE.BoxGeometry(4, 2, 10);
    const trainMaterial = new THREE.MeshStandardMaterial({ 
        color: 0xFF6B35,
        metalness: 0.7,
        roughness: 0.3
    });
    trainSystem.model = new THREE.Mesh(trainGeometry, trainMaterial);
    trainSystem.model.castShadow = true;
    trainSystem.model.receiveShadow = true;
    
    const startPoint = pathSystem.curve.getPoint(0);
    trainSystem.model.position.copy(startPoint);
    scene.add(trainSystem.model);
    
    console.warn('⚠️ تم استخدام قطار بديل');
    loadRailroad();
}

// 🚆 تحديث حركة القطار كل frame
function updateTrain() {
    if (!trainSystem.model || !pathSystem.curve) return;
    
    // إذا كان القطار يتحرك
    if (trainSystem.isMoving) {
        trainSystem.progress += trainSystem.speed;
        
        // عند الوصول للمحطة (دورة كاملة)
        if (trainSystem.progress >= 0.99) {
            console.log('🚆 عودة القطار للمحطة!');
            trainSystem.progress = 0;
            trainSystem.isMoving = false;
            
            // إنزال اللاعب تلقائياً وإكمال المهمة
            if (trainSystem.isBusy) {
                completeTrainMission();
            }
        }
    } else {
        // القطار واقف في المحطة
        trainSystem.progress = trainSystem.stationPosition;
    }
    
    // تحديث موضع القطار على المسار (مع interpolation سلس)
    const point = pathSystem.curve.getPoint(trainSystem.progress);
    trainSystem.model.position.lerp(point, 0.15);  // حركة سلسة
    
    // حساب الاتجاه (Tangent) لتدوير القطار
    const tangent = pathSystem.curve.getTangent(trainSystem.progress).normalize();
    const targetRotation = Math.atan2(tangent.x, tangent.z);
    
    // تدوير سلس للقطار
    let rotationDiff = targetRotation - trainSystem.model.rotation.y;
    
    // منع الدوران الكبير
    if (rotationDiff > Math.PI) rotationDiff -= Math.PI * 2;
    if (rotationDiff < -Math.PI) rotationDiff += Math.PI * 2;
    
    trainSystem.model.rotation.y += rotationDiff * 0.1;  // easing
    
    // ربط الكاميرا بالقطار إذا كان اللاعب راكباً
    if (trainSystem.isBusy) {
        updateTrainCamera();
    }
}

// 🚆 تحديث كاميرا القطار
function updateTrainCamera() {
    if (!trainSystem.model) return;
    
    // موضع الكاميرا - فوق القطار من الخلف
    const cameraHeight = 5;
    const cameraDistance = 12;  // مسافة من القطار
    
    // حساب اتجاه القطار
    const trainDirection = new THREE.Vector3(
        Math.sin(trainSystem.model.rotation.y),
        0,
        Math.cos(trainSystem.model.rotation.y)
    );
    
    // حساب الموضع خلف القطار
    const offsetBack = trainDirection.multiplyScalar(-cameraDistance);
    const targetPos = trainSystem.model.position.clone()
        .add(offsetBack)
        .add(new THREE.Vector3(0, cameraHeight, 0));
    
    // حركة سلسة جداً للكاميرا (easing)
    camera.position.lerp(targetPos, 0.08);
    
    // النظر نحو مقدمة القطار مع ارتفاع
    const lookAtTarget = trainSystem.model.position.clone()
        .add(trainDirection.multiplyScalar(5))
        .add(new THREE.Vector3(0, 2, 0));
    
    // سلاسة النظر
    const currentTarget = new THREE.Vector3();
    camera.getWorldDirection(currentTarget);
    const targetDirection = lookAtTarget.clone().sub(camera.position).normalize();
    
    // تحديث النظر بسلاسة
    const smoothLook = camera.position.clone().add(targetDirection.multiplyScalar(50));
    camera.lookAt(smoothLook);
}

// 🚆 عند الاقتراب من القطار - عرض رسالة التفاعل
function checkTrainInteraction() {
    if (!trainSystem.model) return;
    
    const distance = camera.position.distanceTo(trainSystem.model.position);
    
    // إذا كنت قريب من المحطة والقطار واقف
    if (distance < 25 && !trainSystem.isMoving && !trainSystem.isBusy) {
        const message = document.getElementById('interaction-message') || createInteractionMessage();
        message.textContent = '🚆 اركب القطار! (اضغط E)';
        message.style.display = 'block';
        
        // عند الضغط على E - ركوب القطار
        if (keys['e'] || keys['E']) {
            boardTrain();
            keys['e'] = false;
            keys['E'] = false;
        }
    } 
    // إذا كنت راكباً على القطار والقطار عاد للمحطة
    else if (distance < 25 && trainSystem.isBusy && !trainSystem.isMoving) {
        const message = document.getElementById('interaction-message') || createInteractionMessage();
        message.textContent = '🚆 انزل من القطار! (اضغط E)';
        message.style.display = 'block';
        
        if (keys['e'] || keys['E']) {
            leaveTrain();
            keys['e'] = false;
            keys['E'] = false;
        }
    } else {
        const msg = document.getElementById('interaction-message');
        if (msg) msg.style.display = 'none';
    }
}

// 🚆 ركوب القطار
function boardTrain() {
    console.log('🚆 تصعد اللاعب على القطار!');
    trainSystem.isBusy = true;
    trainSystem.hasRidden = true;
    trainSystem.isMoving = true;  // بدء حركة القطار
    
    // تعطيل حركة المشي
    playerVelocity.set(0, 0, 0);
    
    // إخفاء الـ UI الأساسي
    document.body.style.cursor = 'none';
    
    showNotification('🚆 صعدت على القطار! استمتع برحلتك عبر المدينة الذكية! 🌃');
}

// 🚆 إنزال من القطار
function leaveTrain() {
    console.log('🚆 نزول من القطار');
    trainSystem.isBusy = false;
    
    // إرجاع التحكم للاعب
    document.body.style.cursor = 'auto';
    
    showNotification('🚆 شكراً لك على الرحلة! 👋');
}

// 🚆 إكمال مهمة القطار
function completeTrainMission() {
    console.log('🚆 اكتملت مهمة القطار!');
    
    // البحث عن مهمة القطار
    const trainMission = missionSystem.missions.find(m => m.isTrain);
    if (trainMission && !trainMission.completed) {
        trainMission.completed = true;
        missionSystem.completed++;
        updateMissionsDisplay();
        
        // تطبيق التأثيرات
        updateIndicator('sustainability', indicatorSystem.sustainability + 25);
        updateIndicator('efficiency', indicatorSystem.efficiency + 30);
        
        showNotification('✅ اكتملت مهمة النقل الذكي! المؤشرات تحسّنت! ✨');
        
        // إنزال من القطار
        leaveTrain();
    }
}

// 🆔 إنشاء عنصر رسالة التفاعل
function createInteractionMessage() {
    const msg = document.createElement('div');
    msg.id = 'interaction-message';
    msg.style.cssText = `
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: rgba(0, 0, 0, 0.8);
        color: white;
        padding: 20px 40px;
        border-radius: 10px;
        font-size: 1.5rem;
        z-index: 100;
        display: none;
    `;
    document.body.appendChild(msg);
    return msg;
}

function exitGame() {
    window.location.href = 'levels.html';
}

// 🚆 دالة تبديل التحكم بالقطار (ركب/نزول)
function toggleTrainControl() {
    if (!trainSystem.model) {
        showNotification('⚠️ القطار لم يتم تحميله بعد!');
        return;
    }
    
    const distance = camera.position.distanceTo(trainSystem.model.position);
    
    if (trainSystem.isBusy) {
        // إذا كان على القطار - انزل
        if (distance < 50) {
            leaveTrain();
            document.getElementById('train-btn').innerHTML = '🚆 ركب القطار';
        } else {
            showNotification('⚠️ أنت بعيد عن القطار!');
        }
    } else {
        // إذا لم يكن على القطار - اركب
        if (distance < 25 && !trainSystem.isMoving) {
            boardTrain();
            document.getElementById('train-btn').innerHTML = '🚆 انزل من القطار';
        } else if (trainSystem.isMoving) {
            showNotification('⚠️ القطار يتحرك! انتظر وصوله للمحطة');
        } else {
            showNotification('⚠️ اقترب من المحطة! (المسافة: ' + Math.floor(distance) + ' متر)');
        }
    }
}

// 🎯 تحديث عرض المهمات
function updateMissionsDisplay() {
    const missionsList = document.getElementById('missions-list');
    missionsList.innerHTML = '';
    
    missionSystem.missions.forEach(mission => {
        const missionDiv = document.createElement('div');
        missionDiv.style.cssText = `
            background: ${mission.completed ? '#E3F2FD' : '#FFF3E0'};
            padding: 8px;
            border-radius: 8px;
            border-left: 4px solid ${mission.completed ? '#2196F3' : '#FF9800'};
            cursor: pointer;
            transition: all 0.3s ease;
            margin: 0;
        `;
        missionDiv.innerHTML = `
            <div style="display: flex; gap: 8px; align-items: flex-start;">
                <span style="font-size: 1.2rem;">${mission.icon}</span>
                <div style="flex: 1;">
                    <p style="margin: 0; color: ${mission.completed ? '#2196F3' : '#333'}; font-size: 0.9rem; ${mission.completed ? 'text-decoration: line-through;' : 'font-weight: bold;'}">
                        ${mission.text}
                    </p>
                    <p style="margin: 3px 0 0 0; color: #999; font-size: 0.8rem;">
                        ${mission.completed ? '✓ مكتملة' : 'قيد الإنجاز'}
                    </p>
                </div>
                <span style="font-size: 1.1rem; ${mission.completed ? 'color: #2196F3;' : 'color: #FF9800;'}">${mission.completed ? '✓' : '◯'}</span>
            </div>
        `;
        missionDiv.onmouseover = () => missionDiv.style.transform = 'translateX(-5px)';
        missionDiv.onmouseout = () => missionDiv.style.transform = 'translateX(0)';
        missionsList.appendChild(missionDiv);
    });
    
    // تحديث شريط التقدم
    const progress = (missionSystem.completed / missionSystem.total) * 100;
    document.getElementById('progress-fill').style.width = progress + '%';
    document.getElementById('progress-text').textContent = `${missionSystem.completed}/${missionSystem.total} مهام مكتملة`;
    
    // فحص إكمال جميع المهمات
    if (missionSystem.completed === missionSystem.total && missionSystem.total > 0) {
        setTimeout(showLevelComplete, 500);
    }
}

// ✅ إكمال مهمة
function completeMission(missionId) {
    console.log('🎉 استدعاء completeMission بـ ID:', missionId);
    const mission = missionSystem.missions.find(m => m.id === missionId);
    if (mission && !mission.completed) {
        mission.completed = true;
        missionSystem.completed++;
        updateMissionsDisplay();
        
        showNotification(`ممتاز! 🌟 اكتملت المهمة: ${mission.text}`);
        
        // 📹 عرض نافذة معلومات المهمة
        console.log('استدعاء showMissionInfoPopup من completeMission');
        showMissionInfoPopup(missionId);
    }
}

// 📹 عرض نافذة معلومات المهمة مع الفيديو
function showMissionInfoPopup(missionId) {
    console.log('🎬 محاولة عرض نافذة المهمة:', missionId);
    console.log('currentLevel:', currentLevel);
    console.log('missionDetails:', currentLevel?.missionDetails);
    
    if (!currentLevel || !currentLevel.missionDetails) {
        console.error('❌ خطأ: currentLevel أو missionDetails غير معرّف');
        return;
    }
    
    const missionDetails = currentLevel.missionDetails[missionId];
    console.log('مفاصيل المهمة:', missionDetails);
    
    if (!missionDetails) {
        console.error('❌ لا توجد تفاصيل للمهمة رقم:', missionId);
        return;
    }
    
    try {
        // تحديث معلومات النافذة
        document.getElementById('mission-info-icon').textContent = missionDetails.icon;
        document.getElementById('mission-info-title').textContent = missionDetails.title;
        document.getElementById('mission-info-description').textContent = missionDetails.description;
        
        // تحديث قائمة الفوائد
        const benefitsList = document.getElementById('mission-benefits-list');
        benefitsList.innerHTML = '';
        missionDetails.benefits.forEach(benefit => {
            const li = document.createElement('li');
            li.textContent = benefit;
            benefitsList.appendChild(li);
        });
        
        // إظهار النافذة
        const overlay = document.getElementById('mission-info-overlay');
        const popup = document.getElementById('mission-info-popup');
        
        console.log('عناصر النافذة:', { overlay, popup });
        
        overlay.style.display = 'block';
        popup.style.display = 'block';
        popup.style.animation = 'popupScale 0.5s ease forwards';
        
        console.log('✅ تم عرض النافذة بنجاح');
    } catch (error) {
        console.error('❌ خطأ في عرض النافذة:', error);
    }
}

// 📹 إغلاق نافذة معلومات المهمة
function closeMissionInfoPopup() {
    const popup = document.getElementById('mission-info-popup');
    const overlay = document.getElementById('mission-info-overlay');
    
    // إضافة animation الإغلاق
    popup.classList.add('closing');
    
    setTimeout(() => {
        overlay.style.display = 'none';
        popup.style.display = 'none';
        popup.classList.remove('closing');
    }, 300);
}

// 🤖 فحص تلقائي لإكمال المهمة عند الاقتراب
function checkAutoCompleteMission() {
    console.log('🔍 checking auto-complete...');
    
    const activeMission = missionSystem.missions.find(m => !m.completed);
    if (!activeMission) {
        console.log('✅ جميع المهام مكتملة!');
        return;
    }
    
    console.log('🎯 المهمة الحالية:', activeMission.building);
    
    const targetBuilding = myCityData.find(b => b.name === activeMission.building);
    if (!targetBuilding) {
        console.log('❌ لم أجد المبنى:', activeMission.building);
        return;
    }
    
    // حساب المسافة
    const dx = camera.position.x - targetBuilding.x;
    const dz = camera.position.z - targetBuilding.z;
    const distance = Math.sqrt(dx * dx + dz * dz);
    
    console.log('📍 المسافة:', distance.toFixed(1));
    
    // إذا كنت قريب جداً، أكمل المهمة تلقائياً
    if (distance < 8) {
        console.log('⚠️ في منطقة الإكمال (< 6m)');
        
        // تجنب التكرار
        if (popupSystem.hasAnswered[activeMission.building]) {
            console.log('⏭️ تم إكمال هذا المبنى مسبقاً');
            return;
        }
        
        console.log('🎯🎯🎯 تم الإكمال التلقائي! المسافة:', distance.toFixed(1));
        popupSystem.hasAnswered[activeMission.building] = true;
        
        // 1️⃣ تعليم المهمة كمكتملة
        activeMission.completed = true;
        missionSystem.completed++;
        console.log('✅ missions:', missionSystem.completed, '/', missionSystem.total);
        updateMissionsDisplay();
        showNotification(`ممتاز! 🌟 ${activeMission.text}`);
        
        // 📹 عرض نافذة معلومات المهمة
        showMissionInfoPopup(activeMission.id);
        
        // 2️⃣ تطبيق تأثيرات المبنى على المؤشرات
        const impacts = {
            "مركز الطاقة ⚡": {sustainability: 30, happiness: 10, efficiency: 15},
            "المستشفى 🏥": {sustainability: 5, happiness: 35, efficiency: 15},
            "محطة المترو 🚇": {sustainability: 25, happiness: 20, efficiency: 30},
            "المكتبة 📚": {sustainability: 0, happiness: 25, efficiency: 25}
        };
        
        const buildingImpacts = impacts[activeMission.building];
        console.log('📊 التأثيرات للمبنى', activeMission.building, ':', buildingImpacts);
        
        if (buildingImpacts) {
            console.log('📊 قبل:', {
                sustainability: indicatorSystem.sustainability,
                happiness: indicatorSystem.happiness,
                efficiency: indicatorSystem.efficiency
            });
            
            updateIndicator('sustainability', indicatorSystem.sustainability + buildingImpacts.sustainability);
            updateIndicator('happiness', indicatorSystem.happiness + buildingImpacts.happiness);
            updateIndicator('efficiency', indicatorSystem.efficiency + buildingImpacts.efficiency);
            
            console.log('📊 بعد:', {
                sustainability: indicatorSystem.sustainability,
                happiness: indicatorSystem.happiness,
                efficiency: indicatorSystem.efficiency
            });
            
            showNotification(`📊 المؤشرات تحسّنت! ✨`);
        } else {
            console.warn('❌ لم أجد تأثيرات للمبنى:', activeMission.building);
        }
        
        // 3️⃣ إعادة تعيين للمهمة التالية
        guidanceSystem.popupTriggered = false;
    }
}

// 💬 إظهار إشعار تعليمي
function showNotification(message) {
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        left: 20px;
        background: linear-gradient(135deg, #2196F3, #1976D2);
        color: white;
        padding: 15px 25px;
        border-radius: 10px;
        box-shadow: 0 4px 15px rgba(0,0,0,0.2);
        z-index: 1000;
        animation: slideInLeft 0.5s ease;
        font-weight: bold;
    `;
    notification.textContent = message;
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideOutLeft 0.5s ease';
        setTimeout(() => notification.remove(), 500);
    }, 3000);
}

// 📊 تحديث مؤشر واحد
function updateIndicator(indicatorName, value) {
    console.log(`📊 updateIndicator called: ${indicatorName} = ${value}`);
    
    // حد أقصى 100
    value = Math.min(100, value);
    // حد أدنى 0
    value = Math.max(0, value);
    
    const oldValue = indicatorSystem[indicatorName];
    indicatorSystem[indicatorName] = value;
    console.log(`✅ ${indicatorName} updated: ${oldValue} → ${value}`);
    
    // تحديث العرض
    const indicator = document.getElementById(`${indicatorName}-value`);
    const bar = document.getElementById(`${indicatorName}-bar`);
    
    console.log(`🔍 Looking for: #${indicatorName}-value and #${indicatorName}-bar`);
    console.log(`✓ Found indicator element:`, !!indicator);
    console.log(`✓ Found bar element:`, !!bar);
    
    if (indicator && bar) {
        indicator.textContent = Math.round(value);
        bar.style.width = value + '%';
        console.log(`✅ DOM updated: ${indicatorName} = ${Math.round(value)}%`);
        
        // تأثير بصري للتغيير
        const change = value - oldValue;
        if (change !== 0) {
            showIndicatorChangeAnimation(indicatorName, change);
        }
    } else {
        console.warn(`❌ DOM elements not found for ${indicatorName}`);
    }
}

// 📊 عرض رسالة التغيير في المؤشر
function showIndicatorChangeAnimation(indicatorName, change) {
    const bar = document.getElementById(`${indicatorName}-bar`);
    if (!bar) return;
    
    const changeElement = document.createElement('div');
    const changeText = change > 0 ? `+${Math.round(change)}` : `${Math.round(change)}`;
    const changeClass = change > 0 ? 'change-positive' : 'change-negative';
    
    changeElement.className = `indicator-change ${changeClass}`;
    changeElement.textContent = changeText;
    changeElement.style.left = '50%';
    changeElement.style.top = '0';
    changeElement.style.transform = 'translateX(-50%)';
    
    bar.parentElement.style.position = 'relative';
    bar.parentElement.appendChild(changeElement);
    
    setTimeout(() => changeElement.remove(), 1500);
}

// 📊 تطبيق تأثير القرار على المؤشرات
function applyDecisionImpact(buildingName) {
    console.log('📊 تطبيق التأثيرات للمبنى:', buildingName);
    console.log('📊 indicatorSystem.impacts:', indicatorSystem.impacts);
    
    const impacts = indicatorSystem.impacts[buildingName];
    if (!impacts) {
        console.warn('⚠️ لا توجد تأثيرات للمبنى:', buildingName);
        return;
    }
    
    console.log('✅ التأثيرات الموجودة:', impacts);
    
    // زيادة المؤشرات بناءً على نسب التأثير
    console.log('قبل التحديث - الاستدامة:', indicatorSystem.sustainability);
    updateIndicator('sustainability', indicatorSystem.sustainability + impacts.sustainability);
    updateIndicator('happiness', indicatorSystem.happiness + impacts.happiness);
    updateIndicator('efficiency', indicatorSystem.efficiency + impacts.efficiency);
    console.log('بعد التحديث - الاستدامة:', indicatorSystem.sustainability);
    
    // رسالة توضيحية
    showNotification(`📊 مؤشرات المدينة تحسّنت! ✨`);
}

// 💬 إظهار إشعار تعليمي

// 🎯 عرض Popup التفاعلي للمبنى
function showBuildingPopup(buildingName) {
    // منع عرض popup متعدد
    if (popupSystem.isActive || popupSystem.hasAnswered[buildingName]) {
        return;
    }
    
    const interaction = currentLevel.buildingInteractions[buildingName];
    
    if (!interaction) {
        console.warn(`لا توجد بيانات تفاعل للمبنى: ${buildingName}`);
        return;
    }
    
    // تحديث الـ Popup بالمعلومات الصحيحة
    document.getElementById('popup-icon').textContent = interaction.icon;
    document.getElementById('popup-title').textContent = interaction.title;
    document.getElementById('popup-question').textContent = interaction.question;
    
    // إظهار الـ Popup والـ Overlay
    document.getElementById('popup-overlay').style.display = 'block';
    const popup = document.getElementById('interactive-popup');
    popup.style.display = 'block';
    popup.style.animation = 'popupScale 0.5s ease';
    popup.style.pointerEvents = 'auto';  // تفعيل التفاعل
    
    // تفعيل الأزرار
    document.getElementById('popup-yes-btn').disabled = false;
    document.getElementById('popup-no-btn').disabled = false;
    
    // ربط الأزرار بشكل مباشر (بدل onclick)
    const yesBtn = document.getElementById('popup-yes-btn');
    const noBtn = document.getElementById('popup-no-btn');
    
    // إزالة listeners القديمة
    yesBtn.replaceWith(yesBtn.cloneNode(true));
    noBtn.replaceWith(noBtn.cloneNode(true));
    
    // إضافة listeners جديدة
    document.getElementById('popup-yes-btn').addEventListener('click', () => handlePopupChoice(true));
    document.getElementById('popup-no-btn').addEventListener('click', () => handlePopupChoice(false));
    
    popupSystem.isActive = true;
    popupSystem.currentBuilding = buildingName;
    
    console.log('✅ فتح الـ popup للمبنى:', buildingName);
}

// ✅ معالجة اختيار اللاعب
function handlePopupChoice(isYes) {
    console.log('اختيار اللاعب:', isYes ? 'نعم' : 'لا');
    
    const buildingName = popupSystem.currentBuilding;
    const interaction = currentLevel.buildingInteractions[buildingName];
    
    if (!buildingName || !interaction) {
        console.error('❌ خطأ: بيانات الـ popup غير صحيحة', buildingName, interaction);
        return;
    }
    
    // تعطيل الأزرار مؤقتاً
    document.getElementById('popup-yes-btn').disabled = true;
    document.getElementById('popup-no-btn').disabled = true;
    
    // إظهار النتيجة
    const resultMessage = isYes ? interaction.yesResult : interaction.noResult;
    const resultIcon = isYes ? '✅' : '⚠️';
    
    console.log('النتيجة:', resultMessage);
    
    const popup = document.getElementById('interactive-popup');
    popup.innerHTML = `
        <div class="result-popup">
            <div class="result-icon">${resultIcon}</div>
            <div style="font-size: 1.2rem; margin: 20px 0; line-height: 1.8;">
                ${resultMessage}
            </div>
        </div>
    `;
    
    // إكمال المهمة إذا اختار "نعم"
    if (isYes) {
        console.log('✅ إكمال المهمة رقم:', interaction.missionId);
        completeMission(interaction.missionId);
        
        // 📊 تطبيق تأثير القرار على المؤشرات
        console.log('📊 تطبيق التأثير على المؤشرات للمبنى:', buildingName);
        applyDecisionImpact(buildingName);
        
        // تعليم التفاعل كمكتمل
        popupSystem.hasAnswered[buildingName] = true;
        console.log('✅ تم تعليم المبنى كمكتمل:', buildingName);
    } else {
        console.log('⚠️ رفض الخيار - لم تُكتمل المهمة');
    }
    
    // إغلاق الـ Popup فوراً عند اتخاذ القرار
    closePopup();
}

// ❌ إغلاق Popup (فقط عند ضغط الزر)
function closePopup() {
    console.log('إغلاق الـ popup');
    
    // إغلاق العناصر
    document.getElementById('popup-overlay').style.display = 'none';
    document.getElementById('interactive-popup').style.display = 'none';
    
    // إعادة تعيين الحالة
    popupSystem.isActive = false;
    popupSystem.currentBuilding = null;
    
    console.log('✅ تم إغلاق الـ popup - اللعبة نشطة');
}

// ↗️ إنشاء السهم الإرشادي 3D
function createGuidanceArrow() {
    if (guidanceSystem.arrowMesh) {
        scene.remove(guidanceSystem.arrowMesh);
    }
    
    // مجموعة السهم
    const arrowGroup = new THREE.Group();
    
    // رأس السهم (cone) - أصغر
    const coneGeom = new THREE.ConeGeometry(1.5, 4, 16);
    const coneMat = new THREE.MeshBasicMaterial({ 
        color: guidanceSystem.arrowColor,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.8
    });
    const cone = new THREE.Mesh(coneGeom, coneMat);
    cone.position.z = 5;
    arrowGroup.add(cone);
    
    // جسم السهم (line)
    const lineGeom = new THREE.BufferGeometry();
    lineGeom.setAttribute('position', new THREE.BufferAttribute(
        new Float32Array([0, 0, 0, 0, 0, 10]), 3
    ));
    const lineMat = new THREE.LineBasicMaterial({ 
        color: guidanceSystem.arrowColor,
        linewidth: 2,
        transparent: true,
        opacity: 0.7
    });
    const line = new THREE.Line(lineGeom, lineMat);
    arrowGroup.add(line);
    
    // حلقة بقاعدة السهم - أصغر
    const ringGeom = new THREE.TorusGeometry(2.5, 0.3, 8, 32);
    const ringMat = new THREE.MeshBasicMaterial({ 
        color: guidanceSystem.arrowColor,
        transparent: true,
        opacity: 0.5
    });
    const ring = new THREE.Mesh(ringGeom, ringMat);
    ring.rotation.x = Math.PI / 2;
    arrowGroup.add(ring);
    
    arrowGroup.userData = { isArrow: true, startTime: Date.now() };
    scene.add(arrowGroup);
    guidanceSystem.arrowMesh = arrowGroup;
}

// 📍 تحديث موضع واتجاه السهم
function updateArrowPosition() {
    if (!guidanceSystem.arrowMesh || !guidanceSystem.targetBuilding) return;
    
    // احصل على موضع المبنى
    const target = guidanceSystem.targetBuilding;
    const targetWorldPos = new THREE.Vector3(target.x, 0, target.z);
    
    // احسب موضع السهم: بعيد عن الكاميرا (45 متر بدل 30)
    const arrowDistance = guidanceSystem.currentDistance < 50 ? 50 : 45;
    const targetDir = targetWorldPos.clone()
        .sub(camera.position)
        .normalize();
    
    const arrowPos = camera.position.clone()
        .add(targetDir.multiplyScalar(arrowDistance));
    arrowPos.y = camera.position.y + 8;
    
    guidanceSystem.arrowMesh.position.copy(arrowPos);
    
    // حول السهم ليشير للمبنى
    const direction = targetWorldPos.clone().sub(camera.position);
    const angle = Math.atan2(direction.x, direction.z);
    guidanceSystem.arrowMesh.rotation.y = angle;
    
    // animation بسيط (bounce أخف)
    const elapsed = (Date.now() - guidanceSystem.arrowMesh.userData.startTime) / 1000;
    guidanceSystem.arrowMesh.position.y += Math.sin(elapsed * 2) * 0.3;
    
    // أخفِ السهم عندما تكون قريب جداً
    if (guidanceSystem.currentDistance < 15) {
        guidanceSystem.arrowMesh.traverse(child => {
            if (child.material && child.material.opacity !== undefined) {
                child.material.opacity *= 0.3;
            }
        });
    } else {
        // عود للشفافية الطبيعية
        guidanceSystem.arrowMesh.traverse(child => {
            if (child.material && child.isMesh) {
                if (child.geometry.type === 'ConeGeometry') child.material.opacity = 0.8;
                else if (child.geometry.type === 'TorusGeometry') child.material.opacity = 0.5;
            } else if (child.isLine) {
                child.material.opacity = 0.7;
            }
        });
    }
    
    // تغيير اللون عند الاقتراب
    const color = guidanceSystem.currentDistance < guidanceSystem.proximityThreshold 
        ? guidanceSystem.closingColor 
        : guidanceSystem.arrowColor;
    
    guidanceSystem.arrowMesh.traverse(child => {
        if (child.material && child.material.color) {
            child.material.color.setHex(color);
        }
    });
}

// 🎯 حساب المسافة والاتجاه
function getDirectionAndDistance(fromPos, toPos) {
    const dx = toPos.x - fromPos.x;
    const dz = toPos.z - fromPos.z;
    const distance = Math.sqrt(dx * dx + dz * dz);
    const direction = Math.atan2(dx, dz);
    return { distance, direction };
}

// 📝 عرض الرسالة الإرشادية
function updateGuidanceMessage() {
    if (!guidanceSystem.targetBuilding) return;
    
    const target = guidanceSystem.targetBuilding;
    const { distance } = getDirectionAndDistance(
        { x: camera.position.x, z: camera.position.z },
        { x: target.x, z: target.z }
    );
    
    guidanceSystem.currentDistance = distance;
    
    let message = "";
    let show = true;
    
    if (distance > 150) {
        message = `🧭 امشي في الاتجاه الأخضر`;
    } else if (distance > 80) {
        message = `👣 امشي لقدّام شوية... (${Math.floor(distance)} متر)`;
    } else if (distance > 50) {
        message = `🔍 قربت شوية! (${Math.floor(distance)} متر)`;
    } else if (distance > 10) {
        message = `📍 قربت كتير! تابع (${Math.floor(distance)} متر)`;
    } else {
        message = `✅ وصلت! اضغط للتفاعل 🎯`;
    }
    
    document.getElementById('guidance-msg').textContent = message;
    document.getElementById('guidance-msg').style.display = show ? 'block' : 'none';
}

// ✨ تطبيق تأثير على المبنى الهدف
function applyBuildingHighlight() {
    // إزالة تأثير سابق
    if (guidanceSystem.previousBuildingMesh) {
        guidanceSystem.previousBuildingMesh.traverse(child => {
            if (child.isMesh && child.material) {
                child.material.emissive.setHex(0x000000);
                child.material.emissiveIntensity = 0;
            }
        });
        if (guidanceSystem.glowRing) {
            scene.remove(guidanceSystem.glowRing);
            guidanceSystem.glowRing = null;
        }
    }
    
    if (!guidanceSystem.targetBuilding) return;
    
    // ابحث عن mesh المبنى في buildingMeshes
    const targetMesh = buildingMeshes.find(mesh => 
        mesh.userData && mesh.userData.name === guidanceSystem.targetBuilding.name
    );
    
    if (targetMesh) {
        // إضافة glow خفيف
        targetMesh.traverse(child => {
            if (child.isMesh && child.material) {
                child.material.emissive.setHex(0x4CAF50);
                child.material.emissiveIntensity = 0.3;
            }
        });
        
        // حلقة ضوئية على الأرض
        const ringGeom = new THREE.TorusGeometry(35, 2, 32, 100);
        const ringMat = new THREE.MeshBasicMaterial({
            color: 0x4CAF50,
            transparent: true,
            opacity: 0.4
        });
        const glowRing = new THREE.Mesh(ringGeom, ringMat);
        glowRing.rotation.x = -Math.PI / 2;
        glowRing.position.copy(targetMesh.position);
        glowRing.position.y = 0.1;
        glowRing.userData = { isGuidanceRing: true, startTime: Date.now() };
        
        scene.add(glowRing);
        guidanceSystem.glowRing = glowRing;
        guidanceSystem.previousBuildingMesh = targetMesh;
    }
}

// 🔄 تحديث حلقة الضوء
function updateGlowRing() {
    if (!guidanceSystem.glowRing) return;
    
    const elapsed = (Date.now() - guidanceSystem.glowRing.userData.startTime) / 1000;
    guidanceSystem.glowRing.scale.x = 1 + Math.sin(elapsed * 2) * 0.15;
    guidanceSystem.glowRing.scale.z = 1 + Math.sin(elapsed * 2) * 0.15;
    guidanceSystem.glowRing.material.opacity = 0.4 + Math.sin(elapsed * 2) * 0.1;
}

// 👁️ تحديث نظام الإرشاد الكامل
function updateGuidanceSystem() {
    // احصل على المهمة الحالية
    const activeMission = missionSystem.missions.find(m => !m.completed);
    
    if (!activeMission) {
        // لا توجد مهام متبقية - أخفِ الإرشاد
        if (guidanceSystem.arrowMesh) {
            scene.remove(guidanceSystem.arrowMesh);
            guidanceSystem.arrowMesh = null;
        }
        if (guidanceSystem.glowRing) {
            scene.remove(guidanceSystem.glowRing);
            guidanceSystem.glowRing = null;
        }
        document.getElementById('guidance-msg').style.display = 'none';
        return;
    }
    
    // احصل على المبنى المطلوب
    const targetBuilding = myCityData.find(b => b.name === activeMission.building);
    
    if (targetBuilding !== guidanceSystem.targetBuilding) {
        guidanceSystem.targetBuilding = targetBuilding;
        guidanceSystem.popupTriggered = false;  // إعادة تعيين عند تغيير المبنى
        createGuidanceArrow();
        applyBuildingHighlight();
    }
    
    // حدّث الموضع والرسالة
    updateArrowPosition();
    updateGlowRing();
    updateGuidanceMessage();
    // الـ Popup تم إزالته - التفعيل الآن تلقائي بدون Popup
    
    // إعادة تعيين الـ flag عند الانتقال لمهمة جديدة
    if (targetBuilding !== guidanceSystem.previousTargetBuilding) {
        guidanceSystem.popupTriggered = false;
        guidanceSystem.previousTargetBuilding = targetBuilding;
    }
}

// 🎉 شاشة إكمال المستوى
function showLevelComplete() {
    const avgScore = (indicatorSystem.sustainability + indicatorSystem.happiness + indicatorSystem.efficiency) / 3;
    let starDisplay = '⭐';
    if (avgScore >= 70) starDisplay = '⭐⭐⭐';
    else if (avgScore >= 50) starDisplay = '⭐⭐';
    
    const modal = document.createElement('div');
    modal.style.cssText = `position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0, 0, 0, 0.95); z-index: 2000; display: flex; justify-content: center; align-items: center; animation: fadeIn 0.5s ease; overflow-y: auto; padding: 20px 0;`;
    modal.innerHTML = `
        <div style="background: linear-gradient(135deg, #2196F3, #1976D2); border-radius: 20px; padding: 40px; max-width: 600px; text-align: center; color: white; box-shadow: 0 8px 32px rgba(0,0,0,0.3); margin: auto;">
            <div style="font-size: 4rem; margin-bottom: 15px;">🎉✨</div>
            <h2 style="font-size: 2.5rem; margin-bottom: 15px;">تم إكمال المستوى بنجاح!</h2>
            <div style="background: rgba(255,255,255,0.15); padding: 25px; border-radius: 15px; margin: 25px 0;">
                <h3 style="font-size: 1.3rem; margin-bottom: 20px;">📊 مؤشرات المدينة الذكية</h3>
                <div style="text-align: left; margin-bottom: 15px;"><div style="display: flex; justify-content: space-between; margin-bottom: 8px;"><span>🌱 الاستدامة</span><span>${Math.round(indicatorSystem.sustainability)}%</span></div><div style="background: rgba(255,255,255,0.2); height: 8px; border-radius: 10px; overflow: hidden;"><div style="background: linear-gradient(90deg, #66BB6A, #4CAF50); height: 100%; width: ${indicatorSystem.sustainability}%;"></div></div></div>
                <div style="text-align: left; margin-bottom: 15px;"><div style="display: flex; justify-content: space-between; margin-bottom: 8px;"><span>😊 سعادة السكان</span><span>${Math.round(indicatorSystem.happiness)}%</span></div><div style="background: rgba(255,255,255,0.2); height: 8px; border-radius: 10px; overflow: hidden;"><div style="background: linear-gradient(90deg, #FFD54F, #FFC107); height: 100%; width: ${indicatorSystem.happiness}%;"></div></div></div>
                <div style="text-align: left;"><div style="display: flex; justify-content: space-between; margin-bottom: 8px;"><span>⚙️ كفاءة المدينة</span><span>${Math.round(indicatorSystem.efficiency)}%</span></div><div style="background: rgba(255,255,255,0.2); height: 8px; border-radius: 10px; overflow: hidden;"><div style="background: linear-gradient(90deg, #5C6BC0, #3F51B5); height: 100%; width: ${indicatorSystem.efficiency}%;"></div></div></div>
            </div>
            <div style="background: rgba(255,255,255,0.15); padding: 20px; border-radius: 15px; margin-bottom: 25px;">
                <h3 style="font-size: 1.2rem; margin-bottom: 10px;">🏆 نقاط المدينة الذكية</h3>
                <p style="font-size: 2.5rem; margin: 5px 0;">${Math.round(avgScore)}</p>
                <p style="font-size: 1rem;">${starDisplay}</p>
            </div>
            <div style="background: rgba(255,255,255,0.1); padding: 15px; border-radius: 10px; margin-bottom: 25px; font-size: 0.9rem;">
                <p style="margin: 5px 0;">✓ جميع المهمات اكتملت بنجاح</p>
                <p style="margin: 5px 0;">✓ دعمت الاستدامة والتطور الذكي</p>
                <p style="margin: 5px 0;">✓ ساهمت في تحقيق رؤية 2030 🇸🇦</p>
            </div>
            <div style="display: flex; gap: 15px; flex-wrap: wrap;">
                <button onclick="location.href='game3d_level1.html'" style="flex: 1; min-width: 120px; padding: 12px; background: rgba(255,255,255,0.2); color: white; border: 2px solid white; border-radius: 10px; cursor: pointer; font-weight: bold; font-size: 0.9rem; transition: all 0.3s;">◀️ المستوى 1</button>
                <button onclick="location.href='levels.html'" style="flex: 1; min-width: 120px; padding: 12px; background: white; color: #2196F3; border: none; border-radius: 10px; cursor: pointer; font-weight: bold; font-size: 0.9rem; transition: all 0.3s;">🏠 المستويات</button>
                <button onclick="location.reload()" style="flex: 1; min-width: 120px; padding: 12px; background: rgba(255,255,255,0.2); color: white; border: 2px solid white; border-radius: 10px; cursor: pointer; font-weight: bold; font-size: 0.9rem; transition: all 0.3s;">🔄 إعادة</button>
                <button onclick="location.href='levels.html'" style="flex: 1; min-width: 120px; padding: 12px; background: rgba(255,255,255,0.2); color: white; border: 2px solid white; border-radius: 10px; cursor: pointer; font-weight: bold; font-size: 0.9rem; transition: all 0.3s;">المستوى 3 قريبًا ▶️</button>
            </div>
        </div>
    `;
    document.body.appendChild(modal);
}

// 🎮 تهيئة المشهد ثلاثي الأبعاد
function init() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0xFFB6E1);

    camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.1, 2000);
    camera.position.set(0, playerY, 0);

    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = false;
    document.body.appendChild(renderer.domElement);

    // الإضاءة
    scene.add(new THREE.AmbientLight(0xffffff, 1.5));
    const sun = new THREE.DirectionalLight(0xffffff, 1.5);
    sun.position.set(100, 150, 100);
    scene.add(sun);

    // الأرض - أخضر العشب الطبيعي
    const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(1000, 1000),
        new THREE.MeshStandardMaterial({ 
            color: 0x1B5E3F,
            roughness: 0.95,
            metalness: 0.05,
            map: null
        })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.01;
    scene.add(ground);
    
    // 🧱 جدران المدينة
    const wallMaterial = new THREE.MeshStandardMaterial({ 
        color: 0xFF69B4,
        roughness: 0.6,
        metalness: 0.2
    });
    
    const northWall = new THREE.Mesh(new THREE.PlaneGeometry(1000, 150), wallMaterial);
    northWall.position.set(0, 75, -420);
    scene.add(northWall);
    
    const southWall = new THREE.Mesh(new THREE.PlaneGeometry(1000, 150), wallMaterial);
    southWall.position.set(0, 75, 420);
    southWall.rotation.y = Math.PI;
    scene.add(southWall);
    
    const eastWall = new THREE.Mesh(new THREE.PlaneGeometry(1000, 150), wallMaterial);
    eastWall.position.set(420, 75, 0);
    eastWall.rotation.y = Math.PI / 2;
    scene.add(eastWall);
    
    const westWall = new THREE.Mesh(new THREE.PlaneGeometry(1000, 150), wallMaterial);
    westWall.position.set(-420, 75, 0);
    westWall.rotation.y = -Math.PI / 2;
    scene.add(westWall);
    
    // 🛣️ الطرق السوداء مع خطوط بيضاء
    const blackRoadMaterial = new THREE.MeshStandardMaterial({ 
        color: 0x1a1a1a,
        roughness: 0.7,
        metalness: 0.1
    });
    
    const whiteLinesMaterial = new THREE.MeshStandardMaterial({
        color: 0xFFFFFF,
        roughness: 0.5,
        metalness: 0.2,
        emissive: 0xFFFFFF,
        emissiveIntensity: 0.3
    });
    
    // طرق عمودية (N-S)
    for (let x = -400; x <= 400; x += 80) {
        const verticalRoad = new THREE.Mesh(
            new THREE.PlaneGeometry(6, 810),
            blackRoadMaterial
        );
        verticalRoad.position.set(x, 0.01, 0);
        verticalRoad.rotation.x = -Math.PI / 2;
        scene.add(verticalRoad);
        
        const verticalLine = new THREE.Mesh(
            new THREE.PlaneGeometry(0.4, 810),
            whiteLinesMaterial
        );
        verticalLine.position.set(x, 0.015, 0);
        verticalLine.rotation.x = -Math.PI / 2;
        scene.add(verticalLine);
    }
    
    // طرق أفقية (E-W)
    for (let z = -400; z <= 400; z += 80) {
        const horizontalRoad = new THREE.Mesh(
            new THREE.PlaneGeometry(810, 6),
            blackRoadMaterial
        );
        horizontalRoad.position.set(0, 0.01, z);
        horizontalRoad.rotation.x = -Math.PI / 2;
        scene.add(horizontalRoad);
        
        const horizontalLine = new THREE.Mesh(
            new THREE.PlaneGeometry(810, 0.4),
            whiteLinesMaterial
        );
        horizontalLine.position.set(0, 0.015, z);
        horizontalLine.rotation.x = -Math.PI / 2;
        scene.add(horizontalLine);
    }

    // ☁️ السحب في السماء
    const cloudGeometry = new THREE.PlaneGeometry(80, 40);
    const cloudMaterial = new THREE.MeshBasicMaterial({ 
        color: 0xFFFFFF,
        transparent: true,
        opacity: 0.6,
        side: THREE.DoubleSide
    });
    
    const cloudPositions = [
        { x: -150, y: 120, z: -100 },
        { x: 50, y: 130, z: 200 },
        { x: 200, y: 125, z: -50 },
        { x: -200, y: 135, z: 150 },
        { x: 100, y: 128, z: -150 },
        { x: -100, y: 132, z: 100 }
    ];
    
    cloudPositions.forEach(pos => {
        const cloud = new THREE.Mesh(cloudGeometry, cloudMaterial.clone());
        cloud.position.set(pos.x, pos.y, pos.z);
        cloud.rotation.x = Math.random() * Math.PI;
        cloud.rotation.y = Math.random() * Math.PI;
        cloud.userData = { isCloud: true };
        scene.add(cloud);
    });

    // ☀️ الشمس والهالة
    const sunGeometry = new THREE.SphereGeometry(15, 64, 64);
    const sunMaterial = new THREE.MeshStandardMaterial({ 
        color: 0xFFA500,
        emissive: 0xFFFF00,
        emissiveIntensity: 1.2
    });
    const sunMesh = new THREE.Mesh(sunGeometry, sunMaterial);
    sunMesh.position.set(150, 180, 150);
    scene.add(sunMesh);
    
    const glowGeometry = new THREE.SphereGeometry(25, 32, 32);
    const glowMaterial = new THREE.MeshBasicMaterial({ 
        color: 0xFFDD00,
        transparent: true,
        opacity: 0.15,
        side: THREE.BackSide
    });
    const glowMesh = new THREE.Mesh(glowGeometry, glowMaterial);
    glowMesh.position.copy(sunMesh.position);
    scene.add(glowMesh);

    // ⌨️ معالج الأحداث للحركة
    document.addEventListener('keydown', (e) => {
        keys[e.key.toLowerCase()] = true;
    });
    document.addEventListener('keyup', (e) => {
        keys[e.key.toLowerCase()] = false;
    });

    // 📱 معالجات الكيبورد الافتراضي (للهواتف والأجهزة اللوحية)
    const setupMobileKeyboard = () => {
        const keyboardBtns = document.querySelectorAll('.keyboard-btn');
        const keyboardToggleBtn = document.getElementById('keyboard-toggle-btn');
        const mobileKeyboard = document.getElementById('mobile-keyboard');
        
        // كشف حجم الشاشة
        const isMobileDevice = () => window.innerWidth < 1024;
        
        // إظهار/إخفاء لوحة المفاتيح
        if (keyboardToggleBtn) {
            keyboardToggleBtn.addEventListener('click', () => {
                mobileKeyboard.classList.toggle('show');
            });
        }
        
        // معالجة أزرار الكيبورد
        keyboardBtns.forEach(btn => {
            btn.addEventListener('touchstart', (e) => {
                e.preventDefault();
                const key = btn.getAttribute('data-key');
                keys[key] = true;
                btn.classList.add('active');
            });
            
            btn.addEventListener('touchend', (e) => {
                e.preventDefault();
                const key = btn.getAttribute('data-key');
                keys[key] = false;
                btn.classList.remove('active');
            });
            
            // دعم الفأرة أيضاً
            btn.addEventListener('mousedown', (e) => {
                e.preventDefault();
                const key = btn.getAttribute('data-key');
                keys[key] = true;
                btn.classList.add('active');
            });
            
            btn.addEventListener('mouseup', (e) => {
                e.preventDefault();
                const key = btn.getAttribute('data-key');
                keys[key] = false;
                btn.classList.remove('active');
            });
            
            btn.addEventListener('mouseleave', (e) => {
                const key = btn.getAttribute('data-key');
                keys[key] = false;
                btn.classList.remove('active');
            });
        });
        
        // إظهار الكيبورد الافتراضي على الهواتف فقط
        const updateKeyboardVisibility = () => {
            if (isMobileDevice()) {
                keyboardToggleBtn.classList.add('show');
                // إظهار الكيبورد تلقائياً على الهواتف الصغيرة
                mobileKeyboard.classList.add('show');
            } else {
                keyboardToggleBtn.classList.remove('show');
                mobileKeyboard.classList.remove('show');
            }
        };
        
        updateKeyboardVisibility();
        window.addEventListener('resize', updateKeyboardVisibility);
    };
    
    setupMobileKeyboard();

    // 🎮 نظام التحكم بالنقرة - تفعيل بدون PointerLock
    controls = new THREE.PointerLockControls(camera, document.body);
    // تفعيل التحكم مباشرة بدون الحاجة لضغط الماوس
    controls.lock();

    // 📦 تحميل المباني
    let loadedCount = 0;
    myCityData.forEach((data, idx) => {
        const modelPath = `kenney_city-kit-commercial_2.1 (1)/Models/GLB format/${data.model}`;
        loader.load(modelPath, (gltf) => {
            const model = gltf.scene;
            model.position.set(data.x, 0, data.z);
            model.scale.set(data.scale || 5, data.scale || 5, data.scale || 5);
            model.userData = { 
                name: data.name,
                buildingIndex: idx,
                collisionRadius: (data.scale || 5) * 1.2,
                category: data.category || 'other'
            };
            
            model.traverse(n => { 
                if(n.isMesh) { 
                    // Shadow mapping disabled for performance
                } 
            });

            scene.add(model);
            buildingMeshes.push(model);
            
            loadedCount++;
            if(loadedCount === myCityData.length) {
                loadNatureElements();
            }
        }, undefined, (err) => {
            console.error(`خطأ في تحميل ${data.model}:`, err);
            // Create placeholder box for failed models
            const colors = [0xFF6B6B, 0x4ECDC4, 0x45B7D1, 0xFFA07A, 0x98D8C8];
            const box = new THREE.Mesh(
                new THREE.BoxGeometry(12, 35, 12),
                new THREE.MeshStandardMaterial({ color: colors[Math.floor(Math.random() * colors.length)] })
            );
            box.position.set(data.x, 17.5, data.z);
            box.userData = { 
                name: data.name,
                buildingIndex: idx,
                collisionRadius: 6,
                category: data.category || 'other'
            };
            scene.add(box);
            buildingMeshes.push(box);
            
            loadedCount++;
            if(loadedCount === myCityData.length) {
                loadNatureElements();
            }
        });
    });

    function loadNatureElements() {
        if(natureItems.length === 0) {
            document.getElementById('loading-screen').style.display = 'none';
            loadLevelData();
        } else {
            let natureLoaded = 0;
            natureItems.forEach(item => {
                const naturePath = `kenney_nature-kit/Models/GLTF format/${item.model}`;
                loader.load(naturePath, (gltf) => {
                    const model = gltf.scene;
                    const yPosition = item.groundLevel ? 0 : 0;
                    model.position.set(item.x, yPosition, item.z);
                    model.scale.set(item.scale, item.scale, item.scale);
                    model.rotation.y = item.rotation;
                    
                    // 💥 إضافة collision shape للعناصر الطبيعية
                    let collisionRadius = item.scale * 1.5;
                    
                    // تكبير نطاق التصادم للأشجار
                    if (item.type === 'tree') {
                        collisionRadius = item.scale * 2.0;
                    }
                    // نطاق أكبر للصخور
                    else if (item.type === 'rock') {
                        collisionRadius = item.scale * 1.8;
                    }
                    
                    model.userData = {
                        isNature: true,
                        type: item.type,
                        collisionRadius: collisionRadius
                    };
                    
                    model.traverse(n => { 
                        if(n.isMesh) { 
                            n.userData = {
                                isNature: true,
                                type: item.type,
                                collisionRadius: collisionRadius
                            };
                        } 
                    });
                    
                    scene.add(model);
                    buildingMeshes.push(model);  // إضافته لقائمة الاصطدامات
                    
                    natureLoaded++;
                    if(natureLoaded === natureItems.length) {
                        document.getElementById('loading-screen').style.display = 'none';
                        loadLevelData();
                    }
                }, undefined, (err) => {
                    natureLoaded++;
                    if(natureLoaded === natureItems.length) {
                        document.getElementById('loading-screen').style.display = 'none';
                        loadLevelData();
                    }
                });
            });
        }
    }
}

let cloudTime = 0;
let lightTime = 0;

// 🎬 حلقة الرسم الرئيسية
function animate() {
    requestAnimationFrame(animate);
    
    // حركة السحب البطيئة
    cloudTime += 0.0001;
    const clouds = scene.children.filter(obj => obj.userData && obj.userData.isCloud);
    clouds.forEach(cloud => {
        cloud.position.x += Math.sin(cloudTime + cloud.position.y) * 0.01;
    });
    
    // تغير الإضاءة بشكل طبيعي
    lightTime += 0.01;
    const ambientLight = scene.children.find(obj => obj instanceof THREE.Light && obj.intensity > 1);
    if (ambientLight) {
        ambientLight.intensity = 1.4 + Math.sin(lightTime) * 0.2;
    }
    
    // 👤 نظام الحركة - دائماً نشط بدون الحاجة لـ PointerLock
    {
        const forward = new THREE.Vector3();
        const right = new THREE.Vector3();
        const up = new THREE.Vector3(0, 1, 0);
        
        camera.getWorldDirection(forward);
        forward.y = 0;
        forward.normalize();
        
        right.crossVectors(up, forward).normalize();
        
        playerVelocity.set(0, 0, 0);
        
        if (keys['w']) playerVelocity.add(forward.multiplyScalar(playerSpeed));
        if (keys['s']) playerVelocity.sub(forward.multiplyScalar(playerSpeed));
        if (keys['d']) playerVelocity.add(right.multiplyScalar(playerSpeed));
        if (keys['a']) playerVelocity.sub(right.multiplyScalar(playerSpeed));
        
        const newPos = camera.position.clone().add(playerVelocity);
        
        // 🛡️ فحص الاصطدام مع المباني
        let canMove = true;
        for (let building of buildingMeshes) {
            const buildingPos = building.position;
            const collisionRadius = building.userData.collisionRadius || 8;
            
            const dx = newPos.x - buildingPos.x;
            const dz = newPos.z - buildingPos.z;
            const distance = Math.sqrt(dx * dx + dz * dz);
            
            if (distance < (collisionRadius + playerRadius)) {
                canMove = false;
                break;
            }
        }
        
        if (canMove) {
            camera.position.add(playerVelocity);
        }
        
        // حدود الخريطة
        camera.position.x = Math.max(-400, Math.min(400, camera.position.x));
        camera.position.z = Math.max(-400, Math.min(400, camera.position.z));
        
        camera.position.y = playerY;
        
        // 🔍 نظام كشف المباني - استخدام Raycaster
        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
        const intersects = raycaster.intersectObjects(buildingMeshes, true);
        const uiPanel = document.querySelector('.ui-panel');

        if (intersects.length > 0) {
            let obj = intersects[0].object;
            let buildingData = null;
            
            // Search for userData in hierarchy
            while(obj) {
                if (obj.userData && obj.userData.name) {
                    buildingData = obj.userData;
                    break;
                }
                obj = obj.parent;
            }
            
            if (buildingData && buildingData.name) {
                document.getElementById('b-name').innerText = buildingData.name;
                uiPanel.classList.remove('hidden');
                
                // 🎯 نظام التفاعل - عرض Popup للمباني الرئيسية
                const interactiveBuildings = [
                    'مركز الطاقة ⚡',
                    'المستشفى 🏥',
                    'محطة المترو 🚇',
                    'المكتبة 📚'
                ];
                
                if (interactiveBuildings.includes(buildingData.name)) {
                    // الـ Popup تم حذفه - التفعيل الآن تلقائي عند الاقتراب
                }
            }
        } else {
            uiPanel.classList.add('hidden');
        }
    } // نهاية كتلة الحركة
    
    // 🧭 تحديث نظام الإرشاد الذكي
    updateGuidanceSystem();
    
    // 🤖 فحص تلقائي لإكمال المهمات عند الاقتراب
    checkAutoCompleteMission();
    
    // 🚆 تحديث نظام القطار
    updateTrain();
    checkTrainInteraction();
    
    renderer.render(scene, camera);
}

// 🚀 بدء اللعبة

// 📹 إعداد معالجات أحداث نافذة معلومات المهمة
const missionCloseBtn = document.getElementById('mission-close-btn');
if (missionCloseBtn) {
    missionCloseBtn.addEventListener('click', closeMissionInfoPopup);
}

// إغلاق نافذة المعلومات عند النقر على Overlay
const missionInfoOverlay = document.getElementById('mission-info-overlay');
if (missionInfoOverlay) {
    missionInfoOverlay.addEventListener('click', function(e) {
        if (e.target === this) {
            closeMissionInfoPopup();
        }
    });
}

// معالجة الأخطاء العامة
window.addEventListener('error', (event) => {
    console.error('🔴 خطأ عام:', event.error);
});

window.addEventListener('unhandledrejection', (event) => {
    console.error('🔴 خطأ في Promise:', event.reason);
});

try {
    init();
    animate();
} catch (error) {
    console.error('🔴 خطأ في تهيئة اللعبة:', error);
    document.getElementById('loading-screen').innerHTML = `
        <h2 style="color: red; margin-bottom: 10px;">حدث خطأ في تحميل اللعبة</h2>
        <p style="color: #666; font-size: 0.9rem;">يرجى تحديث الصفحة أو التحقق من اتصالك بالإنترنت</p>
        <button onclick="location.reload()" style="margin-top: 20px; padding: 10px 30px; background: #2196F3; color: white; border: none; border-radius: 5px; cursor: pointer; font-weight: bold;">
            إعادة التحميل
        </button>
    `;
}
