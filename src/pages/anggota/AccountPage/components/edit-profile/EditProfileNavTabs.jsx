import React from "react";
import { FaUser, FaUniversity, FaBriefcase, FaUserFriends } from "react-icons/fa";
import SegmentedControl from "../../../../../components/ui/SegmentedControl";

export const EDIT_PROFILE_TABS = [
  { key: "pribadi", label: "Pribadi & Alamat", icon: FaUser },
  { key: "bank", label: "Rekening Bank", icon: FaUniversity },
  { key: "pekerjaan", label: "Pekerjaan", icon: FaBriefcase },
  { key: "darurat", label: "Kontak Darurat", icon: FaUserFriends },
];

export default function EditProfileNavTabs({ activeTab, onTabSelect }) {
  return (
    <div className="px-3 px-sm-4 pt-3 bg-light border-bottom">
      <SegmentedControl
        ariaLabel="Bagian profil"
        variant="tabs"
        value={activeTab}
        onChange={onTabSelect}
        options={EDIT_PROFILE_TABS.map(({ key, label, icon }) => ({
          value: key,
          label,
          icon,
        }))}
      />
    </div>
  );
}
