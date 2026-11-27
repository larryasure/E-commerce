"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";



import {
  User,
  ShoppingBag,
  Heart,
  MapPin,
  Shield,
  LogOut,
  CheckCircle2,
  LockKeyhole,
  ChevronRight,
  Save,
  AlertCircle,
} from "lucide-react";

import { useAuthStore } from "@/lib/stores/authStore";
import { useWishlistStore } from "@/lib/stores/wishlistStore";
import { axiosInstance } from "@/lib/api/client";

type ActiveSection =
  | "profile"
  | "orders"
  | "wishlist"
  | "addresses"
  | "security";

export default function ProfilePage() {
  const router = useRouter();

  const { user, token, logout } = useAuthStore();
  const { clearWishlist } = useWishlistStore();

  const [activeSection, setActiveSection] = useState<ActiveSection>("profile");

  const [loading, setLoading] = useState(false);

  const [profileData, setProfileData] = useState(() => ({
    bio: user?.profile?.bio ?? "",
    address: user?.profile?.address ?? "",
    phone_number: user?.profile?.phone_number ?? "",
  }));

  const [passwordData, setPasswordData] = useState({
    oldPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [success, setSuccess] = useState("");

  const firstLetter = user?.username?.charAt(0)?.toUpperCase() || "U";

  const displayName = user?.username || "Customer";

  const isVerified = user?.profile?.is_verified;

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target;

    setProfileData((prev) => ({
      ...prev,
      [name]: value,
    }));

    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: "",
      }));
    }

    setSuccess("");
  };

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;

    setPasswordData((prev) => ({
      ...prev,
      [name]: value,
    }));

    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: "",
      }));
    }

    setSuccess("");
  };

  const clearMessages = () => {
    setErrors({});
    setSuccess("");
  };

  const changeSection = (section: ActiveSection) => {
    setActiveSection(section);
    clearMessages();
  };

  const validateProfile = () => {
    const newErrors: Record<string, string> = {};

    if (!profileData.phone_number.trim()) {
      newErrors.phone_number = "Phone number is required.";
    }

    if (!profileData.address.trim()) {
      newErrors.address = "Address is required.";
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  const validatePassword = () => {
    const newErrors: Record<string, string> = {};

    if (!passwordData.oldPassword.trim()) {
      newErrors.oldPassword = "Current password is required.";
    }

    if (!passwordData.newPassword.trim()) {
      newErrors.newPassword = "New password is required.";
    }

    if (passwordData.newPassword && passwordData.newPassword.length < 8) {
      newErrors.newPassword = "Password must be at least 8 characters.";
    }

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      newErrors.confirmPassword = "Passwords do not match.";
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();

    setSuccess("");

    if (!validateProfile() || !token) {
      return;
    }

    setLoading(true);

    try {
      await axiosInstance.patch("/me/profile/", {
        bio: profileData.bio,
        address: profileData.address,
        phone_number: profileData.phone_number,
      });

      setSuccess("Your profile has been updated successfully.");

      setTimeout(() => {
        setSuccess("");
      }, 4000);
    } catch (error: any) {
      setErrors({
        submit:
          error?.response?.data?.detail ||
          error?.message ||
          "Failed to update profile.",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();

    setSuccess("");

    if (!validatePassword() || !token) {
      return;
    }

    setLoading(true);

    try {
      await axiosInstance.post("/change-password/", {
        old_password: passwordData.oldPassword,
        new_password: passwordData.newPassword,
      });

      setSuccess("Your password has been changed successfully.");

      setPasswordData({
        oldPassword: "",
        newPassword: "",
        confirmPassword: "",
      });

      setTimeout(() => {
        setSuccess("");
      }, 4000);
    } catch (error: any) {
      setErrors({
        submit:
          error?.response?.data?.detail ||
          error?.message ||
          "Failed to change password.",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    clearWishlist();

    await logout();

    router.push("/");
  };

  const navigationItems: {
    id: ActiveSection;
    label: string;
    icon: React.ElementType;
    route?: string;
  }[] = [
    {
      id: "profile",
      label: "Profile",
      icon: User,
    },
    {
      id: "orders",
      label: "Orders",
      icon: ShoppingBag,
      route: "/orders",
    },
    {
      id: "wishlist",
      label: "Wishlist",
      icon: Heart,
      route: "/wishlist",
    },
    {
      id: "addresses",
      label: "Addresses",
      icon: MapPin,
    },
    {
      id: "security",
      label: "Security",
      icon: Shield,
    },
  ];

  const handleNavigation = (item: (typeof navigationItems)[number]) => {
    clearMessages();

    if (item.route) {
      router.push(item.route);
      return;
    }
    setActiveSection(item.id);
  };

  return (
    <main className="min-h-screen bg-[#f8f9fb]">
      <div className="mx-auto w-full max-w-6xl  py-4 lg:py-6">
        <div className="mb-8">
          <p className="mb-1 text-[11px] font-bold uppercase tracking-[0.12em] text-gray-400">
            Prime Park
          </p>

          <h1 className="text-2xl font-bold tracking-tight text-[#13315c] sm:text-3xl">
            My Account
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Manage your account, orders and personal information.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-7 lg:grid-cols-[220px_minmax(0,1fr)]">
          <aside className="h-fit rounded-lg border border-gray-200 bg-white">
            <div className="border-b border-gray-100 p-4">
              <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">
                Account
              </p>

              <p className="mt-1 truncate text-sm font-semibold text-gray-900">
                {displayName}
              </p>
            </div>

            <nav className="p-2">
              {navigationItems.map((item) => {
                const Icon = item.icon;

                const isActive = activeSection === item.id && !item.route;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavigation(item)}
                    className={[
                      "flex w-full items-center gap-3 rounded-md px-3 py-2.5",
                      "text-left text-sm font-medium",
                      "transition-colors duration-150",
                      isActive
                        ? "bg-[#f1f5f9] text-[#13315c]"
                        : "text-gray-600 hover:bg-gray-50 hover:text-[#13315c]",
                    ].join(" ")}
                  >
                    <Icon size={17} strokeWidth={1.8} />

                    <span className="flex-1">{item.label}</span>

                    {item.route && (
                      <ChevronRight size={14} className="text-gray-400" />
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="border-t border-gray-100 p-2">
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left text-sm font-medium text-red-600 transition-colors hover:bg-red-50"
              >
                <LogOut size={17} strokeWidth={1.8} />
                Sign out
              </button>
            </div>
          </aside>

          <section className="min-w-0">
            <div className="rounded-lg border border-gray-200 bg-white">
              <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                <div className="flex min-w-0 items-center gap-4">
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#13315c] text-xl font-bold text-white">
                    {firstLetter}
                  </div>

                  <div className="min-w-0">
                    <h2 className="truncate text-xl font-bold capitalize text-gray-900">
                      {displayName}
                    </h2>

                    <p className="mt-0.5 truncate text-sm text-gray-500">
                      {user?.email}
                    </p>

                    <div className="mt-2 flex items-center gap-1.5">
                      {isVerified ? (
                        <>
                          <CheckCircle2 size={14} className="text-green-600" />

                          <span className="text-xs font-semibold text-green-700">
                            Verified account
                          </span>
                        </>
                      ) : (
                        <>
                          <AlertCircle size={14} className="text-amber-600" />

                          <span className="text-xs font-semibold text-amber-700">
                            Verification pending
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {success && (
              <div className="mt-5 flex items-start gap-3 rounded-md border border-green-200 bg-green-50 p-4">
                <CheckCircle2
                  size={17}
                  className="mt-0.5 shrink-0 text-green-600"
                />

                <p className="text-sm font-medium text-green-700">{success}</p>
              </div>
            )}

            {errors.submit && (
              <div className="mt-5 flex items-start gap-3 rounded-md border border-red-200 bg-red-50 p-4">
                <AlertCircle
                  size={17}
                  className="mt-0.5 shrink-0 text-red-600"
                />

                <p className="text-sm font-medium text-red-700">
                  {errors.submit}
                </p>
              </div>
            )}

            {activeSection === "profile" && (
              <>
                {/* OVERVIEW */}
                <div className="mt-7">
                  <div className="mb-4">
                    <h2 className="text-base font-bold text-gray-900">
                      Account overview
                    </h2>

                    <p className="mt-1 text-xs text-gray-500">
                      Your Prime Park account at a glance.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 overflow-hidden rounded-lg border border-gray-200 bg-white sm:grid-cols-3">
                    <div className="border-b border-gray-200 p-5 sm:border-b-0 sm:border-r">
                      <p className="text-[11px] font-medium text-gray-500">
                        Account
                      </p>

                      <p className="mt-2 text-sm font-bold text-[#13315c]">
                        Customer
                      </p>
                    </div>

                    <div className="border-b border-gray-200 p-5 sm:border-b-0 sm:border-r">
                      <p className="text-[11px] font-medium text-gray-500">
                        Email
                      </p>

                      <p className="mt-2 truncate text-sm font-bold text-[#13315c]">
                        {user?.email || "Not provided"}
                      </p>
                    </div>

                    <div className="p-5">
                      <p className="text-[11px] font-medium text-gray-500">
                        Verification
                      </p>

                      <p className="mt-2 text-sm font-bold text-[#13315c]">
                        {isVerified ? "Verified" : "Pending"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* PERSONAL INFORMATION */}
                <div className="mt-8">
                  <div className="mb-4">
                    <h2 className="text-base font-bold text-gray-900">
                      Personal information
                    </h2>

                    <p className="mt-1 text-xs text-gray-500">
                      Keep your contact and delivery information up to date.
                    </p>
                  </div>

                  <form
                    onSubmit={handleUpdateProfile}
                    className="rounded-lg border border-gray-200 bg-white"
                  >
                    <div className="grid grid-cols-1 gap-5 p-5 sm:grid-cols-2 sm:p-6">
                      {/* PHONE */}
                      <div>
                        <label
                          htmlFor="phone_number"
                          className="mb-2 block text-xs font-semibold text-gray-700"
                        >
                          Phone number
                        </label>

                        <input
                          id="phone_number"
                          type="tel"
                          name="phone_number"
                          value={profileData.phone_number}
                          onChange={handleChange}
                          placeholder="Enter your phone number"
                          className={[
                            "w-full rounded-md border bg-white px-3 py-2.5",
                            "text-sm text-gray-900 outline-none",
                            "transition-colors",
                            errors.phone_number
                              ? "border-red-400 focus:border-red-500"
                              : "border-gray-300 focus:border-[#155daf]",
                          ].join(" ")}
                        />

                        {errors.phone_number && (
                          <p className="mt-1.5 text-xs text-red-600">
                            {errors.phone_number}
                          </p>
                        )}
                      </div>

                      {/* ADDRESS */}
                      <div>
                        <label
                          htmlFor="address"
                          className="mb-2 block text-xs font-semibold text-gray-700"
                        >
                          Address
                        </label>

                        <input
                          id="address"
                          type="text"
                          name="address"
                          value={profileData.address}
                          onChange={handleChange}
                          placeholder="Enter your delivery address"
                          className={[
                            "w-full rounded-md border bg-white px-3 py-2.5",
                            "text-sm text-gray-900 outline-none",
                            "transition-colors",
                            errors.address
                              ? "border-red-400 focus:border-red-500"
                              : "border-gray-300 focus:border-[#155daf]",
                          ].join(" ")}
                        />

                        {errors.address && (
                          <p className="mt-1.5 text-xs text-red-600">
                            {errors.address}
                          </p>
                        )}
                      </div>

                      {/* BIO */}
                      <div className="sm:col-span-2">
                        <label
                          htmlFor="bio"
                          className="mb-2 block text-xs font-semibold text-gray-700"
                        >
                          Bio
                        </label>

                        <textarea
                          id="bio"
                          name="bio"
                          value={profileData.bio}
                          onChange={handleChange}
                          rows={4}
                          placeholder="Tell us a little about yourself."
                          className="w-full resize-y rounded-md border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none transition-colors focus:border-[#155daf]"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end border-t border-gray-100 bg-gray-50/60 px-5 py-4 sm:px-6">
                      <button
                        type="submit"
                        disabled={loading}
                        className={[
                          "inline-flex items-center justify-center gap-2",
                          "rounded-md bg-[#13315c] px-5 py-2.5",
                          "text-xs font-bold text-white",
                          "transition-colors",
                          "hover:bg-[#0f274a]",
                          "disabled:cursor-not-allowed disabled:opacity-60",
                        ].join(" ")}
                      >
                        {loading ? (
                          <>
                            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                            Saving...
                          </>
                        ) : (
                          <>
                            <Save size={14} />
                            Save changes
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                </div>
              </>
            )}

            {activeSection === "security" && (
              <div className="mt-7">
                <div className="mb-4">
                  <h2 className="text-base font-bold text-gray-900">
                    Security
                  </h2>

                  <p className="mt-1 text-xs text-gray-500">
                    Keep your Prime Park account secure.
                  </p>
                </div>

                <div className="rounded-lg border border-gray-200 bg-white">
                  <div className="border-b border-gray-100 p-5 sm:p-6">
                    <div className="flex items-start gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-gray-100 text-[#13315c]">
                        <LockKeyhole size={17} />
                      </div>

                      <div>
                        <h3 className="text-sm font-bold text-gray-900">
                          Change password
                        </h3>

                        <p className="mt-1 text-xs leading-5 text-gray-500">
                          Choose a strong password that you do not use on other
                          websites.
                        </p>
                      </div>
                    </div>
                  </div>

                  <form onSubmit={handleChangePassword} className="p-5 sm:p-6">
                    <div className="max-w-xl space-y-5">
                      {/* CURRENT PASSWORD */}
                      <div>
                        <label
                          htmlFor="oldPassword"
                          className="mb-2 block text-xs font-semibold text-gray-700"
                        >
                          Current password
                        </label>

                        <input
                          id="oldPassword"
                          type="password"
                          name="oldPassword"
                          value={passwordData.oldPassword}
                          onChange={handlePasswordChange}
                          autoComplete="current-password"
                          className={[
                            "w-full rounded-md border bg-white px-3 py-2.5",
                            "text-sm text-gray-900 outline-none",
                            "transition-colors",
                            errors.oldPassword
                              ? "border-red-400 focus:border-red-500"
                              : "border-gray-300 focus:border-[#155daf]",
                          ].join(" ")}
                        />

                        {errors.oldPassword && (
                          <p className="mt-1.5 text-xs text-red-600">
                            {errors.oldPassword}
                          </p>
                        )}
                      </div>

                      {/* NEW PASSWORD */}
                      <div>
                        <label
                          htmlFor="newPassword"
                          className="mb-2 block text-xs font-semibold text-gray-700"
                        >
                          New password
                        </label>

                        <input
                          id="newPassword"
                          type="password"
                          name="newPassword"
                          value={passwordData.newPassword}
                          onChange={handlePasswordChange}
                          autoComplete="new-password"
                          className={[
                            "w-full rounded-md border bg-white px-3 py-2.5",
                            "text-sm text-gray-900 outline-none",
                            "transition-colors",
                            errors.newPassword
                              ? "border-red-400 focus:border-red-500"
                              : "border-gray-300 focus:border-[#155daf]",
                          ].join(" ")}
                        />

                        {errors.newPassword && (
                          <p className="mt-1.5 text-xs text-red-600">
                            {errors.newPassword}
                          </p>
                        )}
                      </div>

                      {/* CONFIRM PASSWORD */}
                      <div>
                        <label
                          htmlFor="confirmPassword"
                          className="mb-2 block text-xs font-semibold text-gray-700"
                        >
                          Confirm new password
                        </label>

                        <input
                          id="confirmPassword"
                          type="password"
                          name="confirmPassword"
                          value={passwordData.confirmPassword}
                          onChange={handlePasswordChange}
                          autoComplete="new-password"
                          className={[
                            "w-full rounded-md border bg-white px-3 py-2.5",
                            "text-sm text-gray-900 outline-none",
                            "transition-colors",
                            errors.confirmPassword
                              ? "border-red-400 focus:border-red-500"
                              : "border-gray-300 focus:border-[#155daf]",
                          ].join(" ")}
                        />

                        {errors.confirmPassword && (
                          <p className="mt-1.5 text-xs text-red-600">
                            {errors.confirmPassword}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="mt-6 flex justify-start border-t border-gray-100 pt-5">
                      <button
                        type="submit"
                        disabled={loading}
                        className={[
                          "inline-flex items-center justify-center gap-2",
                          "rounded-md bg-[#13315c] px-5 py-2.5",
                          "text-xs font-bold text-white",
                          "transition-colors",
                          "hover:bg-[#0f274a]",
                          "disabled:cursor-not-allowed disabled:opacity-60",
                        ].join(" ")}
                      >
                        {loading ? (
                          <>
                            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                            Updating...
                          </>
                        ) : (
                          <>
                            <Shield size={14} />
                            Change password
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {activeSection === "addresses" && (
              <div className="mt-7">
                <div className="mb-4">
                  <h2 className="text-base font-bold text-gray-900">
                    Addresses
                  </h2>

                  <p className="mt-1 text-xs text-gray-500">
                    Your saved delivery information.
                  </p>
                </div>

                <div className="rounded-lg border border-gray-200 bg-white p-6">
                  <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-gray-100 text-[#13315c]">
                      <MapPin size={18} />
                    </div>

                    <div>
                      <h3 className="text-sm font-bold text-gray-900">
                        Default delivery address
                      </h3>

                      <p className="mt-1 text-sm text-gray-500">
                        {profileData.address ||
                          "No delivery address has been added yet."}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 border-t border-gray-100 pt-5">
                    <button
                      type="button"
                      onClick={() => setActiveSection("profile")}
                      className="text-xs font-bold text-[#13315c] hover:underline"
                    >
                      Update address in profile
                    </button>
                  </div>
                </div>
              </div>
            )}

            {activeSection === "orders" && (
              <div className="mt-7 rounded-lg border border-gray-200 bg-white p-8 text-center">
                <ShoppingBag
                  size={28}
                  className="mx-auto text-gray-300"
                  strokeWidth={1.5}
                />

                <h2 className="mt-4 text-sm font-bold text-gray-900">
                  Your orders
                </h2>

                <p className="mx-auto mt-1 max-w-sm text-xs leading-5 text-gray-500">
                  View your previous orders, payment status and delivery
                  progress.
                </p>

                <button
                  type="button"
                  onClick={() => router.push("/orders")}
                  className="mt-5 rounded-md bg-[#13315c] px-5 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#0f274a]"
                >
                  View orders
                </button>
              </div>
            )}

            {activeSection === "wishlist" && (
              <div className="mt-7 rounded-lg border border-gray-200 bg-white p-8 text-center">
                <Heart
                  size={28}
                  className="mx-auto text-gray-300"
                  strokeWidth={1.5}
                />

                <h2 className="mt-4 text-sm font-bold text-gray-900">
                  Your wishlist
                </h2>

                <p className="mx-auto mt-1 max-w-sm text-xs leading-5 text-gray-500">
                  Products you save for later will appear in your wishlist.
                </p>

                <button
                  type="button"
                  onClick={() => router.push("/wishlist")}
                  className="mt-5 rounded-md bg-[#13315c] px-5 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#0f274a]"
                >
                  View wishlist
                </button>
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
