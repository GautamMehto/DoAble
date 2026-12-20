import { getInitials } from "../../utils/helper";
import Modal from "react-modal";
import UserDetails from "../UserDetails/UserDetails";
import { useState } from "react";

const ProfileInfo = ({
  userInfo,
  onResetPassword,
  onDeactiveAccount,
  onDeleteAccount,
  onLogout,
}) => {
  const [openUserModal, setOpenUserModal] = useState({
    isShown: false,
  });
  return (
    <div className="flex items-center gap-3">
      <button
        className="size-12 flex items-center justify-center rounded-full text-slate-950 font-medium bg-slate-100 cursor-pointer"
        onClick={() => {
          setOpenUserModal({ isShown: true });
        }}
      >
        {getInitials(userInfo?.fullName)}
      </button>
      <Modal
        isOpen={openUserModal.isShown}
        onRequestClose={() => setOpenUserModal({ isShown: false })}
        style={{
          overlay: {
            backgroundColor: "rgba(0, 0, 0, 0.2)",
            backdropFilter: "blur(2px)",
          },
        }}
        ariaHideApp={false}
        className="bg-white p-5 float-end h-full rounded lg:w-[350px] min-w-[350px] max-w-4/5 border-none pt-20 relative"
      >
        <UserDetails
          userInfo={userInfo}
          onClose={() => setOpenUserModal({ isShown: false })}
          onResetPassword={onResetPassword}
          onDeactiveAccount={onDeactiveAccount}
          onDeleteAccount={onDeleteAccount}
          onLogout={onLogout}
        />
      </Modal>
    </div>
  );
};

export default ProfileInfo;
