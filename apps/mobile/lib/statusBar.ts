import Constants, { ExecutionEnvironment } from "expo-constants";
import { Platform } from "react-native";

/*
 * Quem manda na barra do celular (hora, bateria). No app próprio do iPhone
 * (development build ou loja), cada tela decide pelas opções da pilha
 * (`statusBarStyle`, `statusBarHidden`): o Info.plist liga
 * UIViewControllerBasedStatusBarAppearance (app.json), e aí a API antiga do
 * React Native (`<StatusBar>`, `setStatusBarStyle`) não vale mais. O Expo Go
 * vem com ela desligada e só aceita a API antiga, que também segue no Android.
 */
export const SCREEN_STATUS_BAR =
  Platform.OS === "ios" && Constants.executionEnvironment !== ExecutionEnvironment.StoreClient;
