import React from "react";
import { X } from "lucide-react";
import type { ConversationMember, SearchUserResult } from "@/lib/api";

interface GroupManagementPanelProps {
  members: ConversationMember[];
  isCurrentUserAdmin: boolean;
  currentUserId: string;
  loading: boolean;
  isOpen: boolean;
  onClose: () => void;
  onAddMembers: (members: SearchUserResult[]) => Promise<boolean>;
  onRemoveMember: (memberUserId: string) => Promise<boolean>;
  onUpdateMemberRole: (memberUserId: string, role: "ADMIN" | "MEMBER") => Promise<boolean>;
}

export function GroupManagementPanel({
  members,
  isCurrentUserAdmin,
  currentUserId,
  loading,
  isOpen,
  onClose,
  onAddMembers,
  onRemoveMember,
  onUpdateMemberRole,
}: GroupManagementPanelProps) {
  // For brevity, only show member list and admin controls here.
  return (
    <>
      {isOpen && (
        <button
          type="button"
          aria-label="Close members panel"
          onClick={onClose}
          className="fixed inset-0 z-30 bg-black/40 md:hidden"
        />
      )}

      <aside
        className={`fixed right-0 top-0 z-40 h-full w-[88vw] max-w-sm border-l border-gray-200 bg-white shadow-xl transition-transform duration-200 dark:border-gray-800 dark:bg-gray-900 md:static md:z-auto md:w-72 md:shrink-0 md:translate-x-0 md:shadow-none ${
          isOpen ? "translate-x-0" : "translate-x-full md:translate-x-0"
        }`}
      >
        <div className="flex items-start justify-between border-b border-gray-200 px-4 py-4 dark:border-gray-800">
          <div>
            <h4 className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
              Group Members
            </h4>
            <span className="text-xs text-gray-500 dark:text-gray-400">
              {members.length} members
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800 md:hidden"
            aria-label="Close member management"
          >
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 space-y-2 overflow-y-auto p-3 sm:p-4">
          {members.map((member) => {
            const isSelf = member.userId === currentUserId;
            return (
              <div
                key={member.id}
                className="flex items-start justify-between gap-2 rounded-lg border border-gray-200 px-3 py-2.5 text-xs dark:border-gray-700"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-gray-900 dark:text-white">
                    {member.user.username} {isSelf ? "(You)" : ""}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{member.role}</p>
                </div>
                {isCurrentUserAdmin && !isSelf && (
                  <div className="flex flex-wrap justify-end gap-1.5">
                    <button
                      onClick={() => void onUpdateMemberRole(member.userId, member.role === "ADMIN" ? "MEMBER" : "ADMIN")}
                      disabled={loading}
                      className="rounded bg-blue-600 px-2.5 py-1.5 text-[11px] font-medium text-white hover:bg-blue-700 disabled:opacity-60"
                    >
                      {member.role === "ADMIN" ? "Demote" : "Promote"}
                    </button>
                    <button
                      onClick={() => void onRemoveMember(member.userId)}
                      disabled={loading}
                      className="rounded bg-red-600 px-2.5 py-1.5 text-[11px] font-medium text-white hover:bg-red-700 disabled:opacity-60"
                    >
                      Remove
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
        {/* Add member UI can be added here if needed */}
      </aside>
    </>
  );
}
