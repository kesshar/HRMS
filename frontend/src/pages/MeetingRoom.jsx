import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import API, { SOCKET_URL } from '../services/api';

const MeetingRoom = () => {
  const { meetingId } = useParams();
  const navigate = useNavigate();
  
  const [meeting, setMeeting] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [isAudioEnabled, setIsAudioEnabled] = useState(true);
  const [isVideoEnabled, setIsVideoEnabled] = useState(true);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isParticipantsOpen, setIsParticipantsOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [raisedHands, setRaisedHands] = useState(new Set());
  const [socket, setSocket] = useState(null);
  const [localPeerId, setLocalPeerId] = useState('');
  
  const localVideoRef = useRef(null);
  const screenShareRef = useRef(null);
  const peersRef = useRef({});
  const socketRef = useRef(null);
  const localStreamRef = useRef(null);

  const userId = localStorage.getItem('userId');

  const handleRemoteStream = (remoteUserId, stream) => {
    const videoElement = document.getElementById(`video-${remoteUserId}`);
    if (videoElement) {
      videoElement.srcObject = stream;
    }
  };

  const updateParticipantMedia = (participantUserId, type, enabled) => {
    const videoElement = document.getElementById(`video-${participantUserId}`);
    if (videoElement) {
      if (type === 'audio') {
        videoElement.muted = !enabled;
      } else if (type === 'video') {
        videoElement.style.display = enabled ? 'block' : 'none';
      }
    }
  };

  const handleScreenShareStarted = (data) => {
    const screenElement = document.getElementById(`screen-${data.userId}`);
    if (screenElement) {
      // Handle remote screen share
    }
  };

  const handleScreenShareStopped = (data) => {
    const screenElement = document.getElementById(`screen-${data.userId}`);
    if (screenElement) {
      screenElement.srcObject = null;
    }
  };

  const removePeerConnection = (participantUserId) => {
    if (peersRef.current[participantUserId]) {
      peersRef.current[participantUserId].peerConnection.close();
      delete peersRef.current[participantUserId];
    }
  };

  const createPeerConnection = (remoteUserId) => {
    const configuration = {
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' }
      ]
    };

    const peerConnection = new RTCPeerConnection(configuration);

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(track => {
        peerConnection.addTrack(track, localStreamRef.current);
      });
    }

    peerConnection.ontrack = (event) => {
      handleRemoteStream(remoteUserId, event.streams[0]);
    };

    peerConnection.onicecandidate = (event) => {
      if (event.candidate && socketRef.current) {
        socketRef.current.emit('ice-candidate', {
          targetSocketId: peersRef.current[remoteUserId]?.socketId,
          candidate: event.candidate
        });
      }
    };

    peerConnection.createOffer()
      .then(offer => peerConnection.setLocalDescription(offer))
      .then(() => {
        if (socketRef.current) {
          socketRef.current.emit('offer', {
            targetSocketId: peersRef.current[remoteUserId]?.socketId,
            fromPeerId: localPeerId,
            offer: peerConnection.localDescription
          });
        }
      });

    peersRef.current[remoteUserId] = {
      peerConnection,
      socketId: participants.find(p => p.userId === remoteUserId)?.socketId
    };
  };

  const handleOffer = async (data) => {
    const { from, offer } = data;

    if (!peersRef.current[from]) {
      createPeerConnection(from);
    }

    const peerConnection = peersRef.current[from]?.peerConnection;
    if (peerConnection) {
      await peerConnection.setRemoteDescription(new RTCSessionDescription(offer));
      const answer = await peerConnection.createAnswer();
      await peerConnection.setLocalDescription(answer);

      if (socketRef.current) {
        socketRef.current.emit('answer', {
          targetSocketId: data.from,
          fromPeerId: localPeerId,
          answer: peerConnection.localDescription
        });
      }
    }
  };

  const handleAnswer = async (data) => {
    const { from, answer } = data;
    const peerConnection = peersRef.current[from]?.peerConnection;

    if (peerConnection) {
      await peerConnection.setRemoteDescription(new RTCSessionDescription(answer));
    }
  };

  const handleIceCandidate = async (data) => {
    const { from, candidate } = data;
    const peerConnection = peersRef.current[from]?.peerConnection;

    if (peerConnection) {
      await peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
    }
  };

  const fetchMeetingDetails = async () => {
    try {
      const response = await API.get(`/meetings/${meetingId}`);
      setMeeting(response.data);
    } catch (error) {
      console.error('Error fetching meeting details:', error);
      const prefix = localStorage.getItem('userRole') === 'admin' ? '/admin' : '/employee';
      navigate(`${prefix}/meetings`);
    }
  };

  const initializeSocket = () => {
    const newSocket = io(SOCKET_URL);
    socketRef.current = newSocket;

    newSocket.on('connect', () => {
      setSocket(newSocket);
    });

    newSocket.on('meeting-participants', (data) => {
      setParticipants(data.participants);
      data.participants.forEach(participant => {
        if (participant.userId !== userId) {
          createPeerConnection(participant.userId);
        }
      });
    });

    newSocket.on('participant-joined', (data) => {
      if (data.userId !== userId) {
        createPeerConnection(data.userId);
      }
    });

    newSocket.on('participant-left', (data) => {
      removePeerConnection(data.userId);
      setParticipants(prev => prev.filter(p => p.userId !== data.userId));
    });

    newSocket.on('offer', handleOffer);
    newSocket.on('answer', handleAnswer);
    newSocket.on('ice-candidate', handleIceCandidate);

    newSocket.on('user-audio-changed', (data) => {
      updateParticipantMedia(data.userId, 'audio', data.enabled);
    });

    newSocket.on('user-video-changed', (data) => {
      updateParticipantMedia(data.userId, 'video', data.enabled);
    });

    newSocket.on('screen-share-started', (data) => {
      handleScreenShareStarted(data);
    });

    newSocket.on('screen-share-stopped', (data) => {
      handleScreenShareStopped(data);
    });

    newSocket.on('meeting-chat-message', (data) => {
      setChatMessages(prev => [...prev, data]);
    });

    newSocket.on('meeting-reaction', () => {
      // Handle reactions
    });

    newSocket.on('hand-raised', (data) => {
      setRaisedHands(prev => {
        const newHands = new Set(prev);
        if (data.raised) {
          newHands.add(data.userId);
        } else {
          newHands.delete(data.userId);
        }
        return newHands;
      });
    });

    newSocket.on('meeting-error', (data) => {
      alert(data.message);
      const prefix = localStorage.getItem('userRole') === 'admin' ? '/admin' : '/employee';
      navigate(`${prefix}/meetings`);
    });
  };

  const initializeLocalMedia = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true
      });

      localStreamRef.current = stream;

      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }

      const peerId = `peer_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      setLocalPeerId(peerId);
    } catch (error) {
      console.error('Error accessing media devices:', error);
      alert('Unable to access camera and microphone');
    }
  };

  const joinMeeting = () => {
    if (socketRef.current && localPeerId) {
      socketRef.current.emit('join-meeting', {
        meetingId,
        userId,
        peerId: localPeerId
      });
    }
  };

  const cleanup = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(track => track.stop());
    }

    Object.values(peersRef.current).forEach(({ peerConnection }) => {
      peerConnection.close();
    });

    if (socketRef.current) {
      socketRef.current.disconnect();
    }
  };

  useEffect(() => {
    const start = async () => {
      initializeSocket();
      await Promise.all([fetchMeetingDetails(), initializeLocalMedia()]);
    };
    start();

    return () => {
      cleanup();
    };
  }, []);

  useEffect(() => {
    if (socket && meeting) {
      joinMeeting();
    }
  }, [socket, meeting]);

  const toggleAudio = () => {
    if (localStreamRef.current) {
      const audioTrack = localStreamRef.current.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !isAudioEnabled;
        setIsAudioEnabled(!isAudioEnabled);
        
        if (socketRef.current) {
          socketRef.current.emit('toggle-audio', {
            meetingId,
            userId,
            enabled: !isAudioEnabled
          });
        }
      }
    }
  };

  const toggleVideo = () => {
    if (localStreamRef.current) {
      const videoTrack = localStreamRef.current.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !isVideoEnabled;
        setIsVideoEnabled(!isVideoEnabled);
        
        if (socketRef.current) {
          socketRef.current.emit('toggle-video', {
            meetingId,
            userId,
            enabled: !isVideoEnabled
          });
        }
      }
    }
  };

  const stopScreenShare = () => {
    if (screenShareRef.current) {
      screenShareRef.current.srcObject = null;
    }
    setIsScreenSharing(false);

    if (socketRef.current) {
      socketRef.current.emit('stop-screen-share', {
        meetingId,
        userId
      });
    }
  };

  const toggleScreenShare = async () => {
    try {
      if (!isScreenSharing) {
        const screenStream = await navigator.mediaDevices.getDisplayMedia({
          video: true,
          audio: true
        });

        if (screenShareRef.current) {
          screenShareRef.current.srcObject = screenStream;
        }

        screenStream.getVideoTracks()[0].onended = () => {
          stopScreenShare();
        };

        setIsScreenSharing(true);

        if (socketRef.current) {
          socketRef.current.emit('start-screen-share', {
            meetingId,
            userId,
            streamId: 'screen-share'
          });
        }
      } else {
        stopScreenShare();
      }
    } catch (error) {
      console.error('Error sharing screen:', error);
    }
  };

  const sendMessage = () => {
    if (newMessage.trim() && socketRef.current) {
      socketRef.current.emit('meeting-chat', {
        meetingId,
        userId,
        message: newMessage
      });
      setNewMessage('');
    }
  };

  const toggleRaiseHand = () => {
    if (socketRef.current) {
      const isRaised = raisedHands.has(userId);
      socketRef.current.emit('raise-hand', {
        meetingId,
        userId,
        raised: !isRaised
      });
    }
  };

  const leaveMeeting = () => {
    if (socketRef.current) {
      socketRef.current.emit('leave-meeting', {
        meetingId,
        userId
      });
    }
    const prefix = localStorage.getItem('userRole') === 'admin' ? '/admin' : '/employee';
    navigate(`${prefix}/meetings`);
  };

  if (!meeting) {
    return (
      <main className="flex items-center justify-center min-h-screen bg-[#0F172A] px-4">
        <div className="rounded-lg border border-slate-700 bg-[#1E293B] px-6 py-4 text-sm font-medium text-slate-200">
          Connecting to meeting room...
        </div>
      </main>
    );
  }

  const showSidebar = isChatOpen || isParticipantsOpen;

  return (
    <div className="flex flex-col h-screen bg-[#0F172A] text-white">
      {/* Header */}
      <header className="bg-[#1E293B] border-b border-slate-700 px-4 py-3 flex flex-wrap gap-3 justify-between items-center">
        <div className="flex items-center gap-3 min-w-0">
          <h1 className="text-lg sm:text-xl font-semibold text-white truncate">
            {meeting.title}
          </h1>
          <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-[#1D4ED8] text-white text-xs font-medium tabular-nums shrink-0">
            {participants.length + 1} {participants.length === 0 ? 'participant' : 'participants'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsChatOpen(!isChatOpen)}
            aria-label={isChatOpen ? 'Hide meeting chat' : 'Open meeting chat'}
            aria-pressed={isChatOpen}
            className={`min-h-[44px] min-w-[44px] px-3 rounded-md text-sm font-medium inline-flex items-center justify-center gap-2 border transition-colors ${
              isChatOpen
                ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                : 'bg-[#0F172A] border-slate-600 text-slate-200 hover:bg-slate-700'
            }`}
          >
            <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h8m-8 4h5m8-2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span className="hidden sm:inline">Chat</span>
          </button>

          <button
            type="button"
            onClick={() => setIsParticipantsOpen(!isParticipantsOpen)}
            aria-label={isParticipantsOpen ? 'Hide participants list' : 'Show participants list'}
            aria-pressed={isParticipantsOpen}
            className={`min-h-[44px] min-w-[44px] px-3 rounded-md text-sm font-medium inline-flex items-center justify-center gap-2 border transition-colors ${
              isParticipantsOpen
                ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                : 'bg-[#0F172A] border-slate-600 text-slate-200 hover:bg-slate-700'
            }`}
          >
            <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            <span className="hidden sm:inline">People</span>
          </button>

          <button
            type="button"
            onClick={leaveMeeting}
            className="min-h-[44px] px-4 rounded-md bg-[#DC2626] hover:bg-[#B91C1C] text-white text-sm font-medium transition-colors"
          >
            Leave Meeting
          </button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden relative">
        {/* Main Video Area */}
        <main className="flex-1 p-4 overflow-y-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 h-full auto-rows-fr">
            {/* Local Video */}
            <div className="relative bg-[#1E293B] border border-slate-700 rounded-lg overflow-hidden min-h-[200px]">
              <video
                ref={localVideoRef}
                autoPlay
                muted
                playsInline
                className="w-full h-full object-cover"
              />
              <div className="absolute bottom-3 left-3 rounded bg-[#0F172A]/85 px-2.5 py-1 text-white text-xs font-medium border border-slate-700">
                You {!isAudioEnabled ? '(Muted)' : ''}
              </div>
              {!isVideoEnabled && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#1E293B] gap-2">
                  <div className="w-14 h-14 rounded-full bg-[#0F172A] border border-slate-600 flex items-center justify-center text-slate-300">
                    <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                  </div>
                  <span className="text-xs text-slate-300">Camera off</span>
                </div>
              )}
            </div>

            {/* Remote Videos */}
            {participants.map((participant) => (
              <div key={participant.userId} className="relative bg-[#1E293B] border border-slate-700 rounded-lg overflow-hidden min-h-[200px]">
                <video
                  id={`video-${participant.userId}`}
                  autoPlay
                  playsInline
                  className="w-full h-full object-cover"
                />
                <div className="absolute bottom-3 left-3 rounded bg-[#0F172A]/85 px-2.5 py-1 text-white text-xs font-medium border border-slate-700">
                  {participant.user?.name || 'Participant'}
                </div>
                {raisedHands.has(participant.userId) && (
                  <div className="absolute top-3 right-3 rounded bg-[#B45309] px-2.5 py-1 text-white text-xs font-medium">
                    Hand raised
                  </div>
                )}
              </div>
            ))}

            {/* Screen Share */}
            {isScreenSharing && (
              <div className="md:col-span-2 relative bg-[#1E293B] border border-[#1D4ED8] rounded-lg overflow-hidden min-h-[240px]">
                <video
                  ref={screenShareRef}
                  autoPlay
                  playsInline
                  className="w-full h-full object-contain"
                />
                <div className="absolute top-3 left-3 text-white bg-[#1D4ED8] px-2.5 py-1 rounded text-xs font-medium">
                  Sharing Screen
                </div>
              </div>
            )}
          </div>
        </main>

        {/* Sidebar */}
        {showSidebar && (
          <aside className="w-full sm:w-80 bg-[#1E293B] border-l border-slate-700 flex flex-col absolute inset-y-0 right-0 sm:static z-20">
            {/* Chat Panel */}
            {isChatOpen && (
              <div className="flex-1 flex flex-col border-b border-slate-700 min-h-0">
                <div className="px-4 py-3 border-b border-slate-700 flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-white">Meeting Chat</h2>
                  <button
                    type="button"
                    onClick={() => setIsChatOpen(false)}
                    className="sm:hidden min-h-[40px] min-w-[40px] rounded text-slate-300 hover:bg-slate-700 text-xs"
                    aria-label="Close chat panel"
                  >
                    Close
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                  {chatMessages.length === 0 ? (
                    <p className="text-xs text-slate-400">No messages yet.</p>
                  ) : (
                    chatMessages.map((message, index) => (
                      <div key={index} className="rounded-md bg-[#0F172A] border border-slate-700 px-3 py-2 text-sm text-slate-100">
                        <span className="font-semibold text-slate-300">{message.userId}: </span>
                        <span>{message.message}</span>
                      </div>
                    ))
                  )}
                </div>

                <div className="p-4 border-t border-slate-700">
                  <div className="flex gap-2">
                    <label htmlFor="meeting-chat-input" className="sr-only">
                      Meeting chat message
                    </label>
                    <input
                      id="meeting-chat-input"
                      type="text"
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
                      placeholder="Type a message..."
                      className="flex-1 min-h-[44px] px-3 py-2 bg-[#0F172A] border border-slate-600 text-white placeholder-slate-400 rounded-md text-sm"
                    />
                    <button
                      type="button"
                      onClick={sendMessage}
                      className="min-h-[44px] px-4 py-2 bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-medium rounded-md transition-colors"
                    >
                      Send
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Participants Panel */}
            {isParticipantsOpen && (
              <div className="flex-1 p-4 overflow-y-auto">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-sm font-semibold text-white">Participants</h2>
                  <button
                    type="button"
                    onClick={() => setIsParticipantsOpen(false)}
                    className="sm:hidden min-h-[40px] px-2 rounded text-slate-300 hover:bg-slate-700 text-xs"
                    aria-label="Close participants panel"
                  >
                    Close
                  </button>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between rounded-md bg-[#0F172A] border border-slate-700 px-3 py-2 text-sm text-white">
                    <span>You (Host)</span>
                  </div>
                  {participants.map((participant) => (
                    <div key={participant.userId} className="flex items-center justify-between rounded-md bg-[#0F172A] border border-slate-700 px-3 py-2 text-sm text-white">
                      <span>{participant.user?.name || 'Participant'}</span>
                      {raisedHands.has(participant.userId) && (
                        <span className="text-xs font-medium text-amber-300">Hand raised</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </aside>
        )}
      </div>

      {/* Controls */}
      <footer className="bg-[#1E293B] border-t border-slate-700 px-4 py-3">
        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={toggleAudio}
            aria-label={isAudioEnabled ? 'Mute microphone' : 'Unmute microphone'}
            aria-pressed={!isAudioEnabled}
            className={`min-h-[44px] min-w-[44px] px-4 rounded-md text-sm font-medium inline-flex items-center gap-2 border transition-colors ${
              isAudioEnabled
                ? 'bg-[#0F172A] border-slate-600 text-slate-100 hover:bg-slate-700'
                : 'bg-[#DC2626] border-[#DC2626] text-white hover:bg-[#B91C1C]'
            }`}
          >
            <span>{isAudioEnabled ? 'Mic On' : 'Mic Off'}</span>
          </button>

          <button
            type="button"
            onClick={toggleVideo}
            aria-label={isVideoEnabled ? 'Turn off camera' : 'Turn on camera'}
            aria-pressed={!isVideoEnabled}
            className={`min-h-[44px] min-w-[44px] px-4 rounded-md text-sm font-medium inline-flex items-center gap-2 border transition-colors ${
              isVideoEnabled
                ? 'bg-[#0F172A] border-slate-600 text-slate-100 hover:bg-slate-700'
                : 'bg-[#DC2626] border-[#DC2626] text-white hover:bg-[#B91C1C]'
            }`}
          >
            <span>{isVideoEnabled ? 'Camera On' : 'Camera Off'}</span>
          </button>

          <button
            type="button"
            onClick={toggleScreenShare}
            aria-label={isScreenSharing ? 'Stop screen sharing' : 'Share screen'}
            aria-pressed={isScreenSharing}
            className={`min-h-[44px] min-w-[44px] px-4 rounded-md text-sm font-medium inline-flex items-center gap-2 border transition-colors ${
              isScreenSharing
                ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white hover:bg-[#1E40AF]'
                : 'bg-[#0F172A] border-slate-600 text-slate-100 hover:bg-slate-700'
            }`}
          >
            <span>{isScreenSharing ? 'Sharing Screen' : 'Share Screen'}</span>
          </button>

          <button
            type="button"
            onClick={toggleRaiseHand}
            aria-label={raisedHands.has(userId) ? 'Lower hand' : 'Raise hand'}
            aria-pressed={raisedHands.has(userId)}
            className={`min-h-[44px] min-w-[44px] px-4 rounded-md text-sm font-medium inline-flex items-center gap-2 border transition-colors ${
              raisedHands.has(userId)
                ? 'bg-[#B45309] border-[#B45309] text-white hover:bg-[#92400E]'
                : 'bg-[#0F172A] border-slate-600 text-slate-100 hover:bg-slate-700'
            }`}
          >
            <span>{raisedHands.has(userId) ? 'Hand Raised' : 'Raise Hand'}</span>
          </button>
        </div>
      </footer>
    </div>
  );
};

export default MeetingRoom;
