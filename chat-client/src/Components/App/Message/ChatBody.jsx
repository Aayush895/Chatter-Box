import { useSelector } from 'react-redux';
import PrevChatMessages from './PrevChatMessages';
import EmptyChat from './EmptyChat';
import Loader from '../../Utils/Loader';

function ChatBody({ userChats, senderId, receiverId, areChatsLoading }) {
  const liveMessages = useSelector((state) => state.messages.liveMessages);

  if (areChatsLoading) {
    return <Loader isPending={areChatsLoading} text="Loading chats..." />;
  }

  return (
    <div className="h-full overflow-y-auto py-4 px-3 sm:px-4 bg-[#14111F]">
      {userChats?.data.length == 0 && liveMessages?.length == 0 ? (
        <EmptyChat />
      ) : (
        <>
          <PrevChatMessages
            userChats={userChats}
            sender={senderId}
            receiver={receiverId}
          />
          {liveMessages.map((currMessage, idx) => {
            const isMine = currMessage.from === 'me';
            return (
              <div className={`chat ${isMine ? 'chat-end' : 'chat-start'}`} key={idx}>
                <div
                  className={`chat-bubble before:hidden max-w-[80%] sm:max-w-[65%] wrap-anywhere px-3.5 py-2 text-[15px] sm:text-base ${
                    isMine
                      ? 'bg-[#FF6B4D] text-[#4A1B0C] rounded-[18px_18px_6px_18px]'
                      : 'bg-[#3A3F4B] text-[#F1F3F5] rounded-[18px_18px_18px_6px]'
                  }`}
                >
                  {currMessage.message}
                </div>
              </div>
            );
          })}
        </>
      )}
    </div>
  );
}

export default ChatBody;
