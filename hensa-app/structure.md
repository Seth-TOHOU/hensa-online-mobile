npx expo install react-native-gesture-handler
```

---

## Étape 3 — Structure des dossiers

Crée cette arborescence dans ton projet :
```
HENSA/
├── app/
│   ├── (auth)/
│   │   ├── LoginScreen.tsx
│   │   └── ForgotPasswordScreen.tsx
│   └── (main)/
│       ├── FeedScreen.tsx
│       ├── NotificationsScreen.tsx
│       ├── MessagesScreen.tsx
│       └── ProfileScreen.tsx
├── components/
├── navigation/
│   ├── AppNavigator.tsx
│   ├── AuthNavigator.tsx
│   └── MainNavigator.tsx
├── services/
│   └── authService.ts
├── store/
│   └── authStore.ts
└── constants/
    └── colors.ts