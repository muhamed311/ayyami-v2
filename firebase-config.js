/* =========================================================
   إعدادات Firebase — عشان بياناتك تتحفظ وتفتح من أي جهاز
   ---------------------------------------------------------
   من Firebase Console:
   1) اعمل مشروع جديد.
   2) من Project settings ← General ← Your apps ← Web (</>)
      هتلاقي كائن firebaseConfig — انسخ قيمه هنا.
   3) من Build ← Firestore Database ← Create database.
   4) من Build ← Authentication ← Sign-in method ← Email/Password ← Enable،
      وبعدين Users ← Add user (بريدك وكلمة سر).

   لو القيم دي فاضية، التطبيق بيشتغل عادي ويحفظ في المتصفح بس
   (مش هيفتح من جهاز تاني).
   ========================================================= */

window.AYYAMI_FIREBASE = {
  apiKey: "",
  authDomain: "",
  projectId: "",
  storageBucket: "",
  messagingSenderId: "",
  appId: "",

  /* اسم المستند في Firestore: ayyami/<roomId>
     غيّره لأي كلمة طويلة وصعبة التخمين، وحط نفس الاسم في قواعد Firestore. */
  roomId: "main"
};
