# Ultra Driver Motorista

Aplicativo nativo para motoristas, construído com Expo SDK 58, React Native, TypeScript e Expo Router. O backend não faz parte deste projeto; os dados da tela inicial são simulados.

## Executar

```sh
npm install
npx expo start
```

## Verificações

```sh
npm run typecheck
npx expo install --check
npm run android:export
```

O mapa usa `react-native-maps` e exibe Belém. A leitura de localização requer permissão em primeiro plano e pode ser testada na aba Gestão.
