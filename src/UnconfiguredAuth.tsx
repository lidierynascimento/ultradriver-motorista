import React, { useState } from "react";
import { Alert } from "react-native";
import { useRouter } from "expo-router";
import { AuthForm, AuthLink, Field } from "./AuthForm";

export function UnconfiguredAuth({ signup = false }: { signup?: boolean }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  return <AuthForm title={signup ? "Criar conta" : "Entrar"} subtitle={signup ? "Cadastre-se como motorista" : "Acesse sua conta de motorista"}
    action={signup ? "Criar conta" : "Entrar"} onAction={() => Alert.alert("Clerk não configurado", "Defina EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY para ativar a autenticação.")}
    footer={<><AuthLink text={signup ? "Já tem conta? Entrar" : "Ainda não tem conta? Cadastre-se"} onPress={() => router.push(signup ? "/login" : "/cadastro")}/>
      {!signup && __DEV__ && <AuthLink text="Explorar demonstração" onPress={() => router.replace("/(tabs)")}/>}</>}>
    {signup && <Field label="Nome completo" value={name} onChange={setName}/>}
    <Field label="E-mail" kind="email" value={email} onChange={setEmail}/>
    <Field label="Senha" kind="password" value={password} onChange={setPassword}/>
    {signup && <Field label="Confirmar senha" kind="password" value={confirm} onChange={setConfirm}/>}
  </AuthForm>;
}
