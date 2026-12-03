import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  EMPTY_PASSWORD_FORM,
  NOTIFICATION_CAPABILITY,
  NOTIFICATION_OPTIONS,
  createProfileSnapshot,
  saveProfileSection,
  submitPasswordChange,
  validatePasswordForm,
  validateProfileForm,
} from "./settings.js";

describe("settings validation and persistence workflows", () => {
  it("builds profile snapshot without hardcoded bio and preserves read-only email", () => {
    const snapshot = createProfileSnapshot({
      user: {
        userId: 10,
        name: "Asha Rao",
        email: "asha@college.edu",
        role: "student",
      },
    });

    assert.deepEqual(snapshot, {
      name: "Asha Rao",
      email: "asha@college.edu",
      college: "",
      phone: "",
      degree: "",
      branch: "",
      graduationYear: "",
      skills: "",
    });
    assert.equal("bio" in snapshot, false);
  });

  it("updates name via PUT /api/users/me and invokes refreshUser while creating new academic profile via POST", async () => {
    const events = [];
    const savedSnapshot = createProfileSnapshot({
      user: { name: "Original Name", email: "asha@college.edu" },
    });

    const result = await saveProfileSection({
      formValues: {
        ...savedSnapshot,
        name: "Updated Name",
        email: "tampered@evil.test",
        college: "MIT",
        degree: "B.Tech",
        branch: "CSE",
        graduationYear: "2026",
        phone: "9876543210",
        skills: "Java, React",
      },
      savedSnapshot,
      hasAcademicProfile: false,
      refreshUser: async () => {
        events.push("refreshUser");
      },
      api: {
        updateUserName: async (name) => {
          events.push({ action: "updateUserName", name });
          return { userId: 10, name, email: "asha@college.edu", role: "student" };
        },
        saveAcademicProfile: async (values, exists) => {
          events.push({ action: "saveAcademicProfile", exists, values });
          return {
            exists: true,
            profile: {
              profileId: 5,
              college: values.college,
              degree: values.degree,
              branch: values.branch,
              graduationYear: "2026",
              phone: values.phone,
              skills: values.skills,
            },
          };
        },
      },
    });

    assert.equal(result.ok, true);
    assert.equal(result.hasAcademicProfile, true);
    assert.equal(result.updatedSnapshot.name, "Updated Name");
    assert.equal(result.updatedSnapshot.email, "asha@college.edu");
    assert.equal(result.updatedSnapshot.college, "MIT");
    assert.equal(events.length, 3);
    assert.deepEqual(events[0], { action: "updateUserName", name: "Updated Name" });
    assert.equal(events[1], "refreshUser");
    assert.equal(events[2].action, "saveAcademicProfile");
    assert.equal(events[2].exists, false);
  });

  it("uses PUT (exists=true) when updating an existing profile and avoids fake success on API failure", async () => {
    const savedSnapshot = createProfileSnapshot({
      user: { name: "Asha", email: "asha@college.edu" },
      academicProfile: {
        college: "NIT",
        degree: "B.Tech",
        branch: "ECE",
        graduationYear: 2025,
        phone: "9876543210",
        skills: "C++",
      },
    });

    let capturedExists = null;
    const failureResult = await saveProfileSection({
      formValues: {
        ...savedSnapshot,
        skills: "C++, Python",
      },
      savedSnapshot,
      hasAcademicProfile: true,
      refreshUser: async () => {},
      api: {
        updateUserName: async () => {
          throw new Error("Should not call updateUserName when name unchanged");
        },
        saveAcademicProfile: async (_values, exists) => {
          capturedExists = exists;
          const err = new Error("Backend failure");
          err.response = { status: 500, data: { message: "Profile save failed" } };
          throw err;
        },
      },
    });

    assert.equal(capturedExists, true);
    assert.equal(failureResult.ok, false);
    assert.equal(failureResult.kind, "error");
    assert.equal(failureResult.message, "Profile save failed");
    assert.equal(failureResult.updatedSnapshot.skills, "C++");

    // Cancel restores savedSnapshot
    const restoredOnCancel = { ...failureResult.updatedSnapshot };
    assert.equal(restoredOnCancel.skills, "C++");
  });

  it("preserves refreshed name snapshot if name succeeds before an academic profile save failure", async () => {
    const savedSnapshot = createProfileSnapshot({
      user: { name: "Old Name", email: "asha@college.edu" },
    });
    let refreshed = false;

    const result = await saveProfileSection({
      formValues: {
        ...savedSnapshot,
        name: "New Name",
        college: "BITS",
        degree: "B.E.",
        branch: "CS",
        graduationYear: "2026",
      },
      savedSnapshot,
      hasAcademicProfile: false,
      refreshUser: async () => {
        refreshed = true;
      },
      api: {
        updateUserName: async (name) => ({ name }),
        saveAcademicProfile: async () => {
          const err = new Error("Conflict");
          err.response = { status: 409, data: "Student profile already exists" };
          throw err;
        },
      },
    });

    assert.equal(refreshed, true);
    assert.equal(result.ok, false);
    assert.equal(result.partialUserSaved, true);
    assert.equal(result.updatedSnapshot.name, "New Name");
    assert.equal(result.message, "Student profile already exists");
  });

  it("validates profile fields accurately", () => {
    const invalid = validateProfileForm(
      {
        name: "  ",
        phone: "123",
        college: "",
        degree: "",
        branch: "",
        graduationYear: "1990",
      },
      { hasAcademicProfile: true }
    );
    assert.equal(invalid.isValid, false);
    assert.ok(invalid.errors.name);
    assert.ok(invalid.errors.phone);
    assert.ok(invalid.errors.college);
    assert.ok(invalid.errors.degree);
    assert.ok(invalid.errors.branch);
    assert.ok(invalid.errors.graduationYear);

    const nameOnlyValid = validateProfileForm(
      {
        name: "Asha Rao",
        phone: "",
        college: "",
        degree: "",
        branch: "",
        graduationYear: "",
        skills: "",
      },
      { hasAcademicProfile: false }
    );
    assert.equal(nameOnlyValid.isValid, true);
  });

  it("validates password requirements including min length, match, and differing from current", () => {
    const emptyRes = validatePasswordForm(EMPTY_PASSWORD_FORM);
    assert.equal(emptyRes.isValid, false);
    assert.ok(emptyRes.errors.currentPassword);
    assert.ok(emptyRes.errors.newPassword);
    assert.ok(emptyRes.errors.confirmPassword);

    const shortRes = validatePasswordForm({
      currentPassword: "OldPassword1",
      newPassword: "12345",
      confirmPassword: "12345",
    });
    assert.equal(shortRes.isValid, false);
    assert.match(shortRes.errors.newPassword, /at least 6 characters/);

    const sameRes = validatePasswordForm({
      currentPassword: "SamePassword1",
      newPassword: "SamePassword1",
      confirmPassword: "SamePassword1",
    });
    assert.equal(sameRes.isValid, false);
    assert.match(sameRes.errors.newPassword, /different/);

    const mismatchRes = validatePasswordForm({
      currentPassword: "OldPassword1",
      newPassword: "NewPassword2",
      confirmPassword: "OtherPassword3",
    });
    assert.equal(mismatchRes.isValid, false);
    assert.match(mismatchRes.errors.confirmPassword, /do not match/);
  });

  it("handles incorrect current password error, retry, and field clearing on backend password success", async () => {
    let attempts = 0;
    const wrongResult = await submitPasswordChange({
      passwordValues: {
        currentPassword: "WrongPassword1",
        newPassword: "NewPassword2",
        confirmPassword: "NewPassword2",
      },
      api: {
        changeUserPassword: async () => {
          attempts += 1;
          const err = new Error("Bad request");
          err.response = {
            status: 400,
            data: { message: "Current password is incorrect" },
          };
          throw err;
        },
      },
    });

    assert.equal(attempts, 1);
    assert.equal(wrongResult.ok, false);
    assert.equal(wrongResult.message, "Current password is incorrect");
    assert.equal(wrongResult.resetValues, undefined);

    const successResult = await submitPasswordChange({
      passwordValues: {
        currentPassword: "OldPassword1",
        newPassword: "NewPassword2",
        confirmPassword: "NewPassword2",
      },
      api: {
        changeUserPassword: async (payload) => {
          assert.deepEqual(payload, {
            currentPassword: "OldPassword1",
            newPassword: "NewPassword2",
          });
          return { message: "Password updated successfully" };
        },
      },
    });

    assert.equal(successResult.ok, true);
    assert.equal(successResult.message, "Password updated successfully");
    assert.deepEqual(successResult.resetValues, EMPTY_PASSWORD_FORM);
  });

  it("marks notification delivery and persistence honestly as unavailable/planned", () => {
    assert.equal(NOTIFICATION_CAPABILITY.supported, false);
    assert.equal(NOTIFICATION_CAPABILITY.persistenceAvailable, false);
    assert.ok(NOTIFICATION_CAPABILITY.statusLabel);
    assert.match(NOTIFICATION_CAPABILITY.notice, /not implemented/i);
    assert.ok(NOTIFICATION_OPTIONS.length > 0);
    for (const option of NOTIFICATION_OPTIONS) {
      assert.equal(option.available, false);
    }
  });
});
