import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "expo-router";
import {
  ArrowRight,
  Building2,
  Lock,
  Mail,
  MapPin,
  Phone,
  UserRound,
} from "lucide-react-native";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { Alert, Pressable, View } from "react-native";

import { AlertBanner } from "@/components/common/alert-banner";
import { JoinSocietyPicker, type JoinSocietySelection } from "@/components/society/join-society-picker";
import { AppText } from "@/components/common/app-text";
import { BrandLockup } from "@/components/common/brand-mark";
import { Button } from "@/components/common/button";
import { ScreenHeader } from "@/components/common/screen-header";
import { ScrollScreen, Spacer } from "@/components/common/screen";
import { SegmentedControl } from "@/components/common/segmented-control";
import { FormSkeleton } from "@/components/common/skeleton";
import { ThemeSwitch } from "@/components/common/theme-switch";
import { TextField } from "@/components/common/text-field";
import {
  signupSchema,
  type SignupFormValues,
} from "@/features/profile/schemas";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useAuthStore } from "@/store/auth-store";
import { errorMessage } from "@/utils/errors";

export default function SignupScreen() {
  const router = useRouter();
  const { colors, spacing } = useAppTheme();
  const signUp = useAuthStore((state) => state.signUp);
  const hydrated = useAuthStore((state) => state.hydrated);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
    setValue,
  } = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      address: "",
      societyMode: "create",
      societyName: "",
      inviteCode: "",
      password: "",
      confirmPassword: "",
    },
    mode: "onTouched",
  });

  const societyMode = useWatch({ control, name: "societyMode" });
  const inviteCode = useWatch({ control, name: "inviteCode" }) ?? "";
  const [joinSelection, setJoinSelection] = useState<JoinSocietySelection | null>(null);

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);

    if (values.societyMode === "join" && !joinSelection) {
      setFormError("Find your society and select a building, wing, flat and relationship before submitting.");
      return;
    }

    try {
      await signUp({
        name: values.name,
        email: values.email,
        phone: values.phone,
        address: values.address,
        password: values.password,
        societyMode: values.societyMode,
        societyName:
          values.societyMode === "create" ? values.societyName?.trim() : undefined,
        inviteCode:
          values.societyMode === "join"
            ? values.inviteCode?.trim().toUpperCase()
            : undefined,
        flatId: values.societyMode === "join" ? joinSelection?.flatId : undefined,
        relationship: values.societyMode === "join" ? joinSelection?.relationship : undefined,
      });

      Alert.alert(
        "Account created",
        "Your account is ready. Sign in to continue.",
        [{ text: "OK", onPress: () => router.replace("/(auth)/login") }]
      );
    } catch (error) {
      setFormError(errorMessage(error));
    }
  });

  if (!hydrated) {
    return (
      <ScrollScreen keyboard bottomInset={false} edges={["top"]}>
        <FormSkeleton fields={6} />
      </ScrollScreen>
    );
  }

  return (
    <ScrollScreen keyboard bottomInset={false} edges={["top"]}>
      <ScreenHeader
        showBack
        onBack={() => router.back()}
        eyebrow="Resident access"
        title="Create your account"
        subtitle="Register with your details and create or join a society."
        right={<ThemeSwitch compact />}
      />

      <View style={{ gap: spacing.md, paddingTop: spacing.sm }}>
        {formError ? (
          <AlertBanner
            tone="danger"
            title="Could not create account"
            message={formError}
            onDismiss={() => setFormError(null)}
          />
        ) : null}

        <Controller
          control={control}
          name="name"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextField
              label="Full name"
              icon={UserRound}
              placeholder="Asha Rao"
              autoComplete="name"
              textContentType="name"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.name?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="email"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextField
              label="Email"
              icon={Mail}
              placeholder="you@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              textContentType="emailAddress"
              autoCorrect={false}
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.email?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="phone"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextField
              label="Phone"
              icon={Phone}
              placeholder="+91 98765 43210"
              keyboardType="phone-pad"
              autoComplete="tel"
              textContentType="telephoneNumber"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.phone?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="address"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextField
              label="Flat / address"
              icon={MapPin}
              placeholder="Flat B-402"
              autoComplete="street-address"
              textContentType="fullStreetAddress"
              multiline
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.address?.message}
            />
          )}
        />

        <View style={{ gap: spacing.sm, marginTop: spacing.xs }}>
          <AppText variant="label" color={colors.mutedForeground}>
            Society
          </AppText>
          <Controller
            control={control}
            name="societyMode"
            render={({ field: { onChange, value } }) => (
              <SegmentedControl
                options={[
                  { key: "create" as const, label: "Create new" },
                  { key: "join" as const, label: "Join existing" },
                ]}
                value={value}
                onChange={onChange}
              />
            )}
          />

          {societyMode === "create" ? (
            <Controller
              control={control}
              name="societyName"
              render={({ field: { onChange, onBlur, value } }) => (
                <TextField
                  label="Society name"
                  icon={Building2}
                  placeholder="Palm Grove Residency"
                  value={value ?? ""}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.societyName?.message}
                />
              )}
            />
          ) : (
            <JoinSocietyPicker
              inviteCode={inviteCode}
              onInviteCodeChange={(value) => setValue("inviteCode", value, { shouldValidate: true })}
              onSelectionChange={setJoinSelection}
            />
          )}
        </View>

        <Controller
          control={control}
          name="password"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextField
              label="Password"
              icon={Lock}
              placeholder="At least 8 characters"
              secureTextEntry
              autoCapitalize="none"
              autoComplete="new-password"
              textContentType="newPassword"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.password?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="confirmPassword"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextField
              label="Confirm password"
              icon={Lock}
              placeholder="Repeat your password"
              secureTextEntry
              autoCapitalize="none"
              autoComplete="new-password"
              textContentType="newPassword"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.confirmPassword?.message}
              returnKeyType="go"
              onSubmitEditing={() => {
                void onSubmit();
              }}
            />
          )}
        />

        <Button
          label={societyMode === "join" ? "Submit join request" : "Create account"}
          icon={ArrowRight}
          iconPosition="right"
          onPress={() => {
            void onSubmit();
          }}
          loading={isSubmitting}
          disabled={isSubmitting}
          style={{ marginTop: spacing.sm }}
        />

        <AppText variant="caption" color={colors.mutedForeground} align="center">
          Signup does not sign you in. Use your email and password on the next screen.
        </AppText>

        <Spacer height={spacing.xl} />

        <View style={{ flexDirection: "row", justifyContent: "center", gap: 5 }}>
          <AppText variant="bodySmall" color={colors.mutedForeground}>
            Already registered?
          </AppText>
          <Pressable
            accessibilityRole="link"
            accessibilityLabel="Sign in"
            onPress={() => router.replace("/(auth)/login")}
            hitSlop={8}
          >
            <AppText variant="bodySmall" weight="600" color={colors.primary}>
              Sign in
            </AppText>
          </Pressable>
        </View>

        <View style={{ alignItems: "center", paddingTop: spacing.md }}>
          <BrandLockup subtitle="Resident portal" size={32} />
        </View>
      </View>
    </ScrollScreen>
  );
}
