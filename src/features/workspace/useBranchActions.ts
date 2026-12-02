import { useOwner } from '../owner/OwnerProvider';
import type { BranchAction, WorkspaceRole } from '../../entities/owner/workspace';
import type { OwnerCommand } from '../../entities/owner/model';

export function useBranchActions(role: WorkspaceRole, branchId: string) {
  const { commit } = useOwner();
  return {
    run: (action: BranchAction) => commit({ type: 'workspace.branch', role, branchId, action }),
    order: (action: OwnerCommand) => commit({ type: 'workspace.ownerAction', role, branchId, action }),
  };
}
