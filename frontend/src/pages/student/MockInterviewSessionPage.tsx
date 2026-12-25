import React, { useState, useEffect, useRef } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { interviewService } from '../../services/interviewService';
import { useToast } from '../../context/ToastContext';
import { InterviewMessage } from '../../types';
import { Bot, User, Send } from 'lucide-react';

export const MockInterviewSessionPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const { addToast } = useToast();

  const [messages, setMessages] = useState<InterviewMessage[]>(
    location.state?.session?.messages || [
      {
        id: 'msg-1',
        sender: 'ai',
        text: 'Hello Alex! Welcome to your Technical SDE Mock Interview. Let us begin: Can you describe a challenging bug you debugged in a distributed system?',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]
  );
  const [inputText, setInputText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [questionIndex, setQuestionIndex] = useState(1);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendResponse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || isSending) return;

    const userMsg: InterviewMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: inputText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const updated = [...messages, userMsg];
    setMessages(updated);
    setInputText('');
    setIsSending(true);

    try {
      const session = await interviewService.submitUserResponse(id || 'sess-1', userMsg.text);
      setMessages(session.messages);
      setQuestionIndex(session.currentQuestionIndex);
    } catch (error) {
      setMessages((prev) => prev.filter((message) => message.id !== userMsg.id));
      setInputText(userMsg.text);
      addToast('error', 'Response not saved', error instanceof Error ? error.message : 'Please try again.');
    } finally {
      setIsSending(false);
    }
  };

  const handleFinishSession = () => {
    navigate(`/student/interviews/feedback/${id || 'sess-1'}`);
  };

  return (
    <div className="space-y-4 max-w-4xl mx-auto h-[calc(100vh-8rem)] flex flex-col">
      <div className="bg-slate-900 text-white p-4 rounded-xl flex items-center justify-between shadow-lg">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-brand-600 flex items-center justify-center text-white font-bold">
            <Bot className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-sm font-bold">Structured Interview Practice</h3>
            <p className="text-[10px] text-slate-400">Practice prompts • Turn {questionIndex} / 4</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Badge variant="brand" className="bg-brand-500/20 text-brand-300 border-brand-400">
            Practice Session
          </Badge>
          <Button variant="danger" size="sm" onClick={handleFinishSession}>
            Finish & View Feedback
          </Button>
        </div>
      </div>

      <div className="flex-1 bg-white border border-slate-200 rounded-xl p-4 overflow-y-auto space-y-4 shadow-2xs">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex items-start gap-3 ${msg.sender === 'user' ? 'flex-row-reverse' : ''}`}
          >
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                msg.sender === 'user'
                  ? 'bg-brand-600 text-white'
                  : 'bg-slate-800 text-brand-400 border border-slate-700'
              }`}
            >
              {msg.sender === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
            </div>

            <div
              className={`max-w-xl p-4 rounded-2xl text-xs md:text-sm leading-relaxed ${
                msg.sender === 'user'
                  ? 'bg-brand-600 text-white rounded-tr-none'
                  : 'bg-slate-100 text-slate-800 rounded-tl-none border border-slate-200/80'
              }`}
            >
              <p>{msg.text}</p>
              <span
                className={`block text-[10px] mt-1 text-right ${
                  msg.sender === 'user' ? 'text-brand-200' : 'text-slate-400'
                }`}
              >
                {msg.timestamp}
              </span>
            </div>
          </div>
        ))}
        {isSending && (
          <div className="flex items-center gap-2 text-xs text-slate-400 p-2">
            <Bot className="w-4 h-4 animate-bounce text-brand-500" />
            <span>AI Interviewer is analyzing your response...</span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleSendResponse} className="bg-white border border-slate-200 p-3 rounded-xl flex items-center gap-3 shadow-sm">
        <textarea
          rows={2}
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="Type your structured answer here (STAR method recommended)..."
          className="flex-1 text-xs md:text-sm border-0 focus:ring-0 resize-none text-slate-800 placeholder:text-slate-400"
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleSendResponse(e);
            }
          }}
        />
        <Button type="submit" variant="primary" isLoading={isSending} rightIcon={<Send className="w-4 h-4" />}>
          Send Answer
        </Button>
      </form>
    </div>
  );
};
