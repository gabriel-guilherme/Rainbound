import { useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, Text, View } from "react-native";

import Button from "@/components/common/Button";
import Screen from "@/components/common/Screen";
import TextField from "@/components/common/TextField";
import Title from "@/components/common/Title";
import { signIn } from "@/lib/auth";
import { ME_QUERY_KEY } from "@/lib/session";
import { describeAuthError } from "@rainbound/core/auth/errors";

/*
 * Login com usuário ou e-mail e senha, como no site. Cadastro e "Esqueci a
 * senha" continuam no site por enquanto (a conta é a mesma).
 */
export default function LoginScreen() {
  const queryClient = useQueryClient();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit() {
    if (!identifier.trim() || !password) {
      setError("Preencha o usuário (ou e-mail) e a senha.");
      return;
    }

    setError("");
    setLoading(true);

    try {
      const { error: authError } = await signIn(identifier, password);

      if (authError) {
        setError(describeAuthError(authError));
        return;
      }

      await queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY });
      router.replace("/");
    } catch {
      setError("Sem conexão com o Rainbound. Confira a internet e tente de novo.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} className="flex-1 justify-center gap-8">
        <View className="gap-2">
          <Title size="xl">Rainbound</Title>
          <Text className="font-sans text-base text-contrast/70">Entre com a mesma conta do site.</Text>
        </View>

        <View className="gap-4">
          <TextField
            label="Usuário ou e-mail"
            value={identifier}
            onChangeText={setIdentifier}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="username"
            textContentType="username"
            returnKeyType="next"
          />
          <TextField
            label="Senha"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete="current-password"
            textContentType="password"
            returnKeyType="go"
            onSubmitEditing={() => void submit()}
          />

          {error ? (
            <Text accessibilityRole="alert" className="font-sans text-sm text-danger">
              {error}
            </Text>
          ) : null}

          <Button label="Entrar" onPress={() => void submit()} loading={loading} />
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}
