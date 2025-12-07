"use client";

import { useState, useEffect } from "react";
import { getUser } from "@/lib/auth";
import { supabase } from "@/lib/supabaseClient";
import {
  Settings,
  User,
  Bell,
  Shield,
  Database,
  Mail,
  Phone,
  Save,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Alert, AlertDescription } from "@/components/ui/alert";

export function SettingsContent() {
  const user = getUser();
  const [loading, setLoading] = useState(false);
  const [saveStatus, setSaveStatus] = useState(null);
  const [profileData, setProfileData] = useState({
    full_name: user?.full_name || "",
    email: user?.email || "",
    phone_number: user?.phone_number || "",
  });
  const [notifications, setNotifications] = useState({
    email_alerts: true,
    sms_alerts: false,
    ticket_assignments: true,
    ticket_updates: true,
    sla_breaches: true,
  });

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    setLoading(true);
    setSaveStatus(null);

    try {
      const { error } = await supabase
        .from("users")
        .update({
          full_name: profileData.full_name,
          phone_number: profileData.phone_number,
        })
        .eq("user_id", user?.user_id);

      if (error) throw error;

      setSaveStatus({ type: "success", message: "Profile updated successfully!" });
      // Update local storage
      const updatedUser = { ...user, ...profileData };
      localStorage.setItem("user", JSON.stringify(updatedUser));
    } catch (error) {
      console.error("Error updating profile:", error);
      setSaveStatus({ type: "error", message: "Failed to update profile. Please try again." });
    } finally {
      setLoading(false);
      setTimeout(() => setSaveStatus(null), 5000);
    }
  };

  return (
    <div className="flex flex-1 flex-col gap-4 p-4 lg:p-6 overflow-auto">
      <div className="flex items-center gap-3 mb-2">
        <Settings className="h-8 w-8 text-primary" />
        <div>
          <h1 className="text-3xl font-bold">Settings</h1>
          <p className="text-muted-foreground">Manage your account settings and preferences</p>
        </div>
      </div>

      {saveStatus && (
        <Alert variant={saveStatus.type === "success" ? "default" : "destructive"}>
          {saveStatus.type === "success" ? (
            <CheckCircle2 className="h-4 w-4" />
          ) : (
            <AlertCircle className="h-4 w-4" />
          )}
          <AlertDescription>{saveStatus.message}</AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue="profile" className="w-full">
        <TabsList className="grid w-full max-w-md grid-cols-3">
          <TabsTrigger value="profile">
            <User className="h-4 w-4 mr-2" />
            Profile
          </TabsTrigger>
          <TabsTrigger value="notifications">
            <Bell className="h-4 w-4 mr-2" />
            Notifications
          </TabsTrigger>
          <TabsTrigger value="security">
            <Shield className="h-4 w-4 mr-2" />
            Security
          </TabsTrigger>
        </TabsList>

        <TabsContent value="profile" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Profile Information</CardTitle>
              <CardDescription>Update your personal information</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleProfileUpdate} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="full_name">
                    <User className="h-4 w-4 inline mr-2" />
                    Full Name
                  </Label>
                  <Input
                    id="full_name"
                    value={profileData.full_name}
                    onChange={(e) =>
                      setProfileData({ ...profileData, full_name: e.target.value })
                    }
                    placeholder="Enter your full name"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">
                    <Mail className="h-4 w-4 inline mr-2" />
                    Email Address
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    value={profileData.email}
                    disabled
                    className="bg-muted"
                  />
                  <p className="text-xs text-muted-foreground">
                    Email cannot be changed. Contact administrator to update.
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phone_number">
                    <Phone className="h-4 w-4 inline mr-2" />
                    Phone Number
                  </Label>
                  <Input
                    id="phone_number"
                    type="tel"
                    value={profileData.phone_number}
                    onChange={(e) =>
                      setProfileData({ ...profileData, phone_number: e.target.value })
                    }
                    placeholder="Enter your phone number"
                  />
                  <p className="text-xs text-muted-foreground">
                    10 digits without country code (e.g., 9876543210)
                  </p>
                </div>

                <Button type="submit" disabled={loading}>
                  <Save className="h-4 w-4 mr-2" />
                  {loading ? "Saving..." : "Save Changes"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notifications" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Notification Preferences</CardTitle>
              <CardDescription>Choose how you want to be notified</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="email_alerts">Email Alerts</Label>
                  <p className="text-sm text-muted-foreground">
                    Receive notifications via email
                  </p>
                </div>
                <Switch
                  id="email_alerts"
                  checked={notifications.email_alerts}
                  onCheckedChange={(checked) =>
                    setNotifications({ ...notifications, email_alerts: checked })
                  }
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="sms_alerts">SMS Alerts</Label>
                  <p className="text-sm text-muted-foreground">
                    Receive notifications via SMS (requires phone number)
                  </p>
                </div>
                <Switch
                  id="sms_alerts"
                  checked={notifications.sms_alerts}
                  onCheckedChange={(checked) =>
                    setNotifications({ ...notifications, sms_alerts: checked })
                  }
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="ticket_assignments">Ticket Assignments</Label>
                  <p className="text-sm text-muted-foreground">
                    Get notified when tickets are assigned to you
                  </p>
                </div>
                <Switch
                  id="ticket_assignments"
                  checked={notifications.ticket_assignments}
                  onCheckedChange={(checked) =>
                    setNotifications({ ...notifications, ticket_assignments: checked })
                  }
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="ticket_updates">Ticket Updates</Label>
                  <p className="text-sm text-muted-foreground">
                    Get notified about updates on your tickets
                  </p>
                </div>
                <Switch
                  id="ticket_updates"
                  checked={notifications.ticket_updates}
                  onCheckedChange={(checked) =>
                    setNotifications({ ...notifications, ticket_updates: checked })
                  }
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="sla_breaches">SLA Breach Alerts</Label>
                  <p className="text-sm text-muted-foreground">
                    Get notified when SLA is about to breach or has breached
                  </p>
                </div>
                <Switch
                  id="sla_breaches"
                  checked={notifications.sla_breaches}
                  onCheckedChange={(checked) =>
                    setNotifications({ ...notifications, sla_breaches: checked })
                  }
                />
              </div>

              <Button>
                <Save className="h-4 w-4 mr-2" />
                Save Notification Preferences
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="security" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Security Settings</CardTitle>
              <CardDescription>Manage your account security</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Password</Label>
                <p className="text-sm text-muted-foreground">
                  Password management is handled by your administrator. Contact them to reset your password.
                </p>
              </div>

              <div className="space-y-2">
                <Label>Account Role</Label>
                <p className="text-sm text-muted-foreground">
                  Your role: <span className="font-semibold">{user?.role || "User"}</span>
                </p>
              </div>

              <div className="space-y-2">
                <Label>Session Information</Label>
                <p className="text-sm text-muted-foreground">
                  You are currently logged in as: <span className="font-semibold">{user?.email}</span>
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

