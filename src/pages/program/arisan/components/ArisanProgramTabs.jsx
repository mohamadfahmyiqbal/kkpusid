import React from "react";
import PropTypes from "prop-types";
import { MdAccountBalance, MdGroup } from "react-icons/md";
import SegmentedControl from "../../../../components/ui/SegmentedControl";

export const PROGRAM_OPTIONS = [
  { label: "Pinjaman Lunak", key: "pinjaman", icon: MdAccountBalance },
  { label: "Arisan", key: "arisan", icon: MdGroup },
];

export default function ArisanProgramTabs({ activeTab, onTabChange }) {
  return (
    <div className="mb-4 px-2">
      <SegmentedControl
        ariaLabel="Program"
        variant="tabs"
        value={activeTab}
        onChange={onTabChange}
        options={PROGRAM_OPTIONS.map((opt) => ({
          value: opt.key,
          label: opt.label,
          icon: opt.icon,
        }))}
      />
    </div>
  );
}

ArisanProgramTabs.propTypes = {
  activeTab: PropTypes.string.isRequired,
  onTabChange: PropTypes.func.isRequired,
};
