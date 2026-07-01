import React, { useState, useMemo, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip as RechartsTooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { CheckCircle2, Calendar, Wallet, Map, Receipt, Plus, Filter, ExternalLink, MessageCircle, Eye, User, Lock, LogOut, Bell, Clock, Heart, Pencil, Trash2, Save, X } from 'lucide-react';

const formatCurrency = (value) => {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
};

const generateSavingsPlan = () => {
  const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  const currentYear = 2026;
  
  return months.map((month, index) => {
    const dueDate = new Date(currentYear, index, 27, 23, 59, 59);
    let status = 'Pendente';
    if (index < 4) status = 'Pago'; 
    
    return {
      id: index + 1,
      month: `${month}/${currentYear}`,
      dueDate: dueDate,
      amountExpectedTotal: 800, 
      gabi: {
        status: status,
        amountDeposited: status === 'Pago' ? 400 : 0,
        depositDate: status === 'Pago' ? new Date(currentYear, index, 25).toISOString().split('T')[0] : null
      },
      lisa: {
        status: status,
        amountDeposited: status === 'Pago' ? 400 : 0,
        depositDate: status === 'Pago' ? new Date(currentYear, index, 25).toISOString().split('T')[0] : null
      }
    };
  });
};

const calculateLateFees = (dueDate, amountExpected, paymentDateStr) => {
  const paymentDate = paymentDateStr ? new Date(paymentDateStr + 'T12:00:00') : new Date(); 
  if (paymentDate <= dueDate) return { isLate: false, fine: 0, interest: 0, total: amountExpected, daysLate: 0 };
  const diffTime = Math.abs(paymentDate - dueDate);
  const diffDays = Math.max(0, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
  if (diffDays === 0) return { isLate: false, fine: 0, interest: 0, total: amountExpected, daysLate: 0 };
  const fine = amountExpected * 0.02;
  const dailyInterestRate = 0.01 / 30;
  const interest = amountExpected * dailyInterestRate * diffDays;
  return { isLate: true, fine: fine, interest: interest, total: amountExpected + fine + interest, daysLate: diffDays };
};

const PersonSavings = ({ personName, personKey, personData, item, onPay }) => {
  const todayStr = new Date().toISOString().split('T')[0];
  const [dateVal, setDateVal] = useState(todayStr);
  const isPaid = personData.status === 'Pago';
  const baseAmount = item.amountExpectedTotal / 2;
  const fees = !isPaid ? calculateLateFees(item.dueDate, baseAmount, dateVal) : null;

  return (
    <div className={`p-4 rounded-xl border transition-all ${isPaid ? 'bg-[#e8f1f9] border-[#d9d7ef]' : fees?.isLate ? 'bg-red-50 border-red-200' : 'bg-white border-[#d9d7ef]'}`}>
      <h4 className="font-bold text-[#1f252f] flex items-center gap-2 mb-3">
        {personName}
        {isPaid && <CheckCircle2 size={16} className="text-green-600" />}
      </h4>
      {isPaid ? (
        <div className="space-y-1 text-sm">
          <div className="flex justify-between text-[#1f252f]"><span>Valor pago:</span><span className="font-bold text-green-600">{formatCurrency(personData.amountDeposited)}</span></div>
          <div className="flex justify-between text-[#1f252f]/60 text-xs mt-1"><span>Data:</span><span>{new Date(personData.depositDate + 'T12:00:00').toLocaleDateString('pt-BR')}</span></div>
        </div>
      ) : (
        <div className="space-y-2 text-sm">
          <div className="flex justify-between text-[#1f252f]"><span>Valor Base:</span><span className="font-medium text-[#1f252f]">{formatCurrency(baseAmount)}</span></div>
          <div className="mt-2">
            <label className="text-[11px] text-[#1f252f]/60 font-medium block mb-1">Data do Depósito</label>
            <input type="date" value={dateVal} onChange={(e) => setDateVal(e.target.value)} className="w-full bg-white border border-[#d9d7ef] text-[#1f252f] text-xs rounded-lg p-1.5 outline-none focus:border-[#57449a] focus:ring-1 focus:ring-[#57449a]" />
          </div>
          {fees?.isLate && (
            <div className="pt-2 border-t border-[#d9d7ef]/60 mt-2 space-y-1">
              <div className="flex justify-between text-xs text-[#1f252f]"><span>Multa (2%):</span><span className="text-red-600">+ {formatCurrency(fees.fine)}</span></div>
              <div className="flex justify-between text-xs text-[#1f252f]"><span>Juros (1% a.m.):</span><span className="text-red-600">+ {formatCurrency(fees.interest)}</span></div>
              <div className="flex justify-between text-sm font-bold text-[#1f252f] pt-1"><span>Total a pagar:</span><span className="text-red-600">{formatCurrency(fees.total)}</span></div>
              <p className="text-[9px] text-red-500 text-right leading-none">{fees.daysLate} dias de atraso</p>
            </div>
          )}
          <button onClick={() => onPay(item.id, personKey, dateVal, fees ? fees.total : baseAmount)} className={`w-full mt-3 py-2 rounded-lg text-white text-xs font-bold transition-transform active:scale-95 ${fees?.isLate ? 'bg-red-600 hover:bg-red-700' : 'bg-[#57449a] hover:bg-[#45367a]'}`}>
            Marcar como Pago
          </button>
        </div>
      )}
    </div>
  );
};

const SavingsCard = ({ item, handlePayInstallment, handleSaveInstallment }) => {
  const isFullyPaid = item.gabi.status === 'Pago' && item.lisa.status === 'Pago';
  const [isEditing, setIsEditing] = useState(false);
  const [editItem, setEditItem] = useState(null);

  const startEdit = () => {
    setEditItem({
      ...item,
      dueDateStr: item.dueDate.toISOString().split('T')[0],
      gabi: { ...item.gabi },
      lisa: { ...item.lisa }
    });
    setIsEditing(true);
  };

  const saveEdit = () => {
    const updated = {
      ...editItem,
      dueDate: new Date(editItem.dueDateStr + 'T23:59:59')
    };
    handleSaveInstallment(updated);
    setIsEditing(false);
  };

  if (isEditing && editItem) {
    return (
      <div className="p-5 rounded-2xl border-2 border-[#57449a] shadow-md bg-white">
        <h3 className="font-bold text-[#1f252f] text-lg mb-4 flex items-center gap-2"><Pencil size={18} className="text-[#57449a]"/> Editar: {item.month}</h3>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="text-xs font-bold text-[#57449a] block mb-1">Vencimento da Parcela</label>
            <input type="date" value={editItem.dueDateStr} onChange={e => setEditItem({...editItem, dueDateStr: e.target.value})} className="w-full bg-[#e8f1f9] border border-[#d9d7ef] text-[#1f252f] rounded-lg p-2 outline-none focus:border-[#57449a]" />
          </div>
          <div>
            <label className="text-xs font-bold text-[#57449a] block mb-1">Valor Base Total (R$)</label>
            <input type="number" value={editItem.amountExpectedTotal} onChange={e => setEditItem({...editItem, amountExpectedTotal: Number(e.target.value)})} className="w-full bg-[#e8f1f9] border border-[#d9d7ef] text-[#1f252f] rounded-lg p-2 outline-none focus:border-[#57449a]" />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 bg-[#e8f1f9] rounded-xl border border-[#d9d7ef]">
            <h4 className="font-bold text-[#1f252f] mb-3">Gabi</h4>
            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold text-[#1f252f]/70 block mb-1">Status</label>
                <select value={editItem.gabi.status} onChange={e => setEditItem({...editItem, gabi: {...editItem.gabi, status: e.target.value}})} className="w-full bg-white border border-[#d9d7ef] text-[#1f252f] rounded-lg p-2 outline-none">
                  <option value="Pendente">Pendente</option>
                  <option value="Pago">Pago</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-[#1f252f]/70 block mb-1">Valor Pago</label>
                <input type="number" value={editItem.gabi.amountDeposited} onChange={e => setEditItem({...editItem, gabi: {...editItem.gabi, amountDeposited: Number(e.target.value)}})} className="w-full bg-white border border-[#d9d7ef] text-[#1f252f] rounded-lg p-2 outline-none" />
              </div>
              <div>
                <label className="text-xs font-bold text-[#1f252f]/70 block mb-1">Data de Pagamento</label>
                <input type="date" value={editItem.gabi.depositDate || ''} onChange={e => setEditItem({...editItem, gabi: {...editItem.gabi, depositDate: e.target.value}})} className="w-full bg-white border border-[#d9d7ef] text-[#1f252f] rounded-lg p-2 outline-none" />
              </div>
            </div>
          </div>

          <div className="p-4 bg-[#e8f1f9] rounded-xl border border-[#d9d7ef]">
            <h4 className="font-bold text-[#1f252f] mb-3">Lisa</h4>
            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold text-[#1f252f]/70 block mb-1">Status</label>
                <select value={editItem.lisa.status} onChange={e => setEditItem({...editItem, lisa: {...editItem.lisa, status: e.target.value}})} className="w-full bg-white border border-[#d9d7ef] text-[#1f252f] rounded-lg p-2 outline-none">
                  <option value="Pendente">Pendente</option>
                  <option value="Pago">Pago</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-[#1f252f]/70 block mb-1">Valor Pago</label>
                <input type="number" value={editItem.lisa.amountDeposited} onChange={e => setEditItem({...editItem, lisa: {...editItem.lisa, amountDeposited: Number(e.target.value)}})} className="w-full bg-white border border-[#d9d7ef] text-[#1f252f] rounded-lg p-2 outline-none" />
              </div>
              <div>
                <label className="text-xs font-bold text-[#1f252f]/70 block mb-1">Data de Pagamento</label>
                <input type="date" value={editItem.lisa.depositDate || ''} onChange={e => setEditItem({...editItem, lisa: {...editItem.lisa, depositDate: e.target.value}})} className="w-full bg-white border border-[#d9d7ef] text-[#1f252f] rounded-lg p-2 outline-none" />
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 mt-5 border-t border-[#d9d7ef] pt-4">
          <button onClick={() => setIsEditing(false)} className="px-4 py-2 font-bold text-[#1f252f]/70 hover:bg-[#e8f1f9] rounded-xl transition-colors">Cancelar</button>
          <button onClick={saveEdit} className="px-4 py-2 font-bold text-white bg-[#57449a] hover:bg-[#45367a] rounded-xl transition-colors flex items-center gap-2"><Save size={16}/> Salvar Alterações</button>
        </div>
      </div>
    );
  }

  return (
    <div className={`p-5 rounded-2xl border transition-all duration-300 hover:shadow-md bg-white ${isFullyPaid ? 'border-[#57449a] shadow-sm' : 'border-[#d9d7ef]'}`}>
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="font-bold text-[#1f252f] text-lg">{item.month}</h3>
          <p className="text-xs text-[#1f252f]/60 font-medium">Vencimento: {item.dueDate.toLocaleDateString('pt-BR')}</p>
        </div>
        <div className="flex gap-2 items-center">
          <button onClick={startEdit} className="p-1.5 text-[#57449a] hover:bg-[#e8f1f9] rounded-full transition-colors" title="Editar parcela">
             <Pencil size={18} />
          </button>
          {isFullyPaid ? <span className="bg-[#e8f1f9] text-[#57449a] p-1.5 rounded-full"><CheckCircle2 size={18} /></span> : <span className="bg-[#e8f1f9] text-[#57449a] p-1.5 rounded-full"><Calendar size={18} /></span>}
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <PersonSavings personName="Gabi" personKey="gabi" personData={item.gabi} item={item} onPay={handlePayInstallment} />
        <PersonSavings personName="Lisa" personKey="lisa" personData={item.lisa} item={item} onPay={handlePayInstallment} />
      </div>
    </div>
  );
};

export default function ViagemApp() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loginStep, setLoginStep] = useState('choose');
  const [selectedUser, setSelectedUser] = useState(null);
  const [passwordInput, setPasswordInput] = useState('');
  const [loginError, setLoginError] = useState('');
  const [currentUser, setCurrentUser] = useState(null);

  const [activeTab, setActiveTab] = useState('resumo');
  const [savings, setSavings] = useState(generateSavingsPlan());
  const [totalGoal, setTotalGoal] = useState(9600);
  
  // Frase inspiradora
  const [quote, setQuote] = useState({ text: 'Bora juntar dinheiro pra essa viagem incrível!', lastEditedBy: 'Sistema' });
  const [isEditingQuote, setIsEditingQuote] = useState(false);
  const [tempQuote, setTempQuote] = useState('');
  
  const [expenses, setExpenses] = useState([
    { id: 1, description: 'Passagens Aéreas', category: 'Transporte', amount: 3500, status: 'Pago', date: '2026-02-10' },
    { id: 2, description: 'Hotel Mendoza', category: 'Hospedagem', amount: 1200, status: 'Pendente', date: '2026-06-15' },
    { id: 3, description: 'Seguro Viagem', category: 'Documentação', amount: 300, status: 'Pago', date: '2026-03-01' },
    { id: 4, description: 'Restaurante Azafrán', category: 'Alimentação', amount: 450, status: 'Pendente', date: '2026-08-10' },
    { id: 5, description: 'Passeio Vinícola', category: 'Passeios', amount: 600, status: 'Pendente', date: '2026-08-11' },
  ]);

  const [newExpense, setNewExpense] = useState({ description: '', category: 'Alimentação', amount: '', status: 'Pendente', date: '' });
  const [expenseFilter, setExpenseFilter] = useState('Todos');

  const [researches, setResearches] = useState([
    { id: 1, author: 'Gabi', date: '18/06/2026 14:30', text: 'Achei uma hospedagem no booking super bem localizada em Palermo!', link: 'https://booking.com', value: 1500, rating: 'Em conta', seenBy: { Gabi: true, Lisa: false }, comments: [{ id: 1, author: 'Lisa', text: 'Amei! Perto de tudo e o preço tá ótimo.' }] }
  ]);
  const [newRes, setNewRes] = useState({ text: '', link: '', value: '', rating: 'Em conta' });
  const [resFilter, setResFilter] = useState('Todos');
  const [commentInputs, setCommentInputs] = useState({});

  const [itinerary, setItinerary] = useState([
    { id: 1, title: 'Dia 1: Chegada em Santiago', date: '2027-02-10', time: '14:00', description: 'Check-in no hotel, caminhada pelo centro histórico e jantar no Pátio Bellavista.' },
    { id: 2, title: 'Dia 2: Vinícolas do Vale do Maipo', date: '2027-02-11', time: '09:00', description: 'Degustação de vinhos nas vinícolas Concha y Toro ou Undurraga.' },
    { id: 3, title: 'Dia 4: Travessia dos Andes até Mendoza', date: '2027-02-13', time: '08:00', description: 'Viagem épica de ônibus cruzando a Cordilheira dos Andes. Vistas de tirar o fôlego!' },
    { id: 4, title: 'Dia 5: Malbec e Mendoza', date: '2027-02-14', time: '10:00', description: 'Passeio de bicicleta pelas vinícolas de Mendoza com almoço harmonizado.' },
    { id: 5, title: 'Dia 7: Voo para Buenos Aires', date: '2027-02-16', time: '15:00', description: 'Chegada na capital portenha, explorar Puerto Madero e jantar uma bela parrilla.' }
  ]);
  const [newItinerary, setNewItinerary] = useState({ title: '', date: '', time: '', description: '' });
  const [editingItineraryId, setEditingItineraryId] = useState(null);
  const [editItineraryData, setEditItineraryData] = useState({ title: '', date: '', time: '', description: '' });

  const [activities, setActivities] = useState([
    { id: 2, user: 'Sistema', text: 'Aplicativo de Viagem inicializado e atualizado para a versão mais recente.', date: '26/06/2026 18:00', timestamp: Date.now() - 10000, readBy: [] },
    { id: 1, user: 'Gabi', text: 'Publicou uma nova pesquisa sobre Hospedagem em Palermo.', date: '18/06/2026 14:30', timestamp: Date.now() - 20000, readBy: [] }
  ]);
  
  const [dismissedAlerts, setDismissedAlerts] = useState([]);

  const logActivity = (text, userOverride = null) => {
    const timestamp = Date.now();
    setActivities(prev => [{ id: timestamp, user: userOverride || currentUser || 'Sistema', text, date: new Date().toLocaleString('pt-BR'), timestamp, readBy: [] }, ...prev]);
  };

  const currentNotifs = useMemo(() => {
    let generated = [];
    const today = new Date();
    
    savings.forEach(s => {
      ['gabi', 'lisa'].forEach(personKey => {
        const personData = s[personKey];
        if (personData.status !== 'Pago') {
          const diffTime = s.dueDate.getTime() - today.getTime();
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
          const personName = personKey === 'gabi' ? 'Gabi' : 'Lisa';
          
          if (diffDays < 0) {
            generated.push({
              id: `late-${s.id}-${personKey}`,
              type: 'alert',
              date: today.toLocaleString('pt-BR'),
              user: 'Sistema',
              text: `Atraso! O depósito de ${s.month} da ${personName} está atrasado há ${Math.abs(diffDays)} dias.`,
              timestamp: today.getTime() + s.id
            });
          } else if (diffDays <= 5) {
            generated.push({
              id: `upcoming-${s.id}-${personKey}`,
              type: 'alert',
              date: today.toLocaleString('pt-BR'),
              user: 'Sistema',
              text: `Vencimento próximo: O depósito de ${s.month} da ${personName} vence em ${diffDays} dias.`,
              timestamp: today.getTime() + s.id
            });
          }
        }
      });
    });

    const activeAlerts = generated.filter(g => !dismissedAlerts.some(d => d.id === g.id && d.user === currentUser));
    const activeActivities = activities.filter(a => !(a.readBy || []).includes(currentUser));

    return [...activeAlerts, ...activeActivities].sort((a, b) => b.timestamp - a.timestamp);
  }, [savings, activities, dismissedAlerts, currentUser]);

  const handleMarkAsRead = (notif) => {
    if (notif.type === 'alert') {
        setDismissedAlerts(prev => [...prev, { id: notif.id, user: currentUser }]);
    } else {
        setActivities(prev => prev.map(a => a.id === notif.id ? { ...a, readBy: [...(a.readBy || []), currentUser] } : a));
    }
    logActivity(`Marcou a notificação "${notif.text.substring(0, 30)}..." como lida.`, currentUser);
  };

  const handleLoginSubmit = (e) => {
    e.preventDefault();
    setLoginError('');
    if (selectedUser === 'Gabi' && passwordInput === 'gabiargentina') {
      setCurrentUser('Gabi');
      setIsLoggedIn(true);
      logActivity('Fez login no painel.', 'Gabi');
    } else if (selectedUser === 'Lisa' && passwordInput === 'lisachile') {
      setCurrentUser('Lisa');
      setIsLoggedIn(true);
      logActivity('Fez login no painel.', 'Lisa');
    } else {
      setLoginError('Senha incorreta. Tente novamente.');
    }
  };

  const handleLogout = () => {
    logActivity('Fez logout do painel.', currentUser);
    setIsLoggedIn(false);
    setLoginStep('choose');
    setSelectedUser(null);
    setPasswordInput('');
  };

  const totalExpenses = useMemo(() => expenses.reduce((acc, curr) => acc + curr.amount, 0), [expenses]);
  const totalPaidExpenses = useMemo(() => expenses.filter(e => e.status === 'Pago').reduce((acc, curr) => acc + curr.amount, 0), [expenses]);
  const totalSaved = useMemo(() => savings.reduce((acc, curr) => acc + curr.gabi.amountDeposited + curr.lisa.amountDeposited, 0), [savings]);
  const saldo = totalGoal - totalExpenses;
  
  const analysisText = useMemo(() => {
    if (saldo < 0) return `Atenção: A sua meta atual (${formatCurrency(totalGoal)}) não cobre todas as despesas estimadas (${formatCurrency(totalExpenses)}). O ideal é reajustar a meta, aumentando em pelo menos ${formatCurrency(Math.abs(saldo))} para que a viagem fique tranquila!`;
    if (totalSaved < totalExpenses) return `Planejamento excelente! A meta cobre as despesas (Saldo de ${formatCurrency(saldo)}). Porém, o valor que vocês já depositaram e guardaram até o momento (${formatCurrency(totalSaved)}) ainda não é suficiente para pagar todas as despesas. Continuem focadas nos depósitos mensais!`;
    return `Incrível! Vocês já guardaram ${formatCurrency(totalSaved)}, o que já é suficiente para cobrir 100% das despesas de ${formatCurrency(totalExpenses)}. A viagem está garantida, e ainda sobra um saldo de ${formatCurrency(saldo)} no planejamento!`;
  }, [totalGoal, totalExpenses, totalSaved, saldo]);

  const expensesByCategory = useMemo(() => {
    const data = {};
    const categoryColors = { 
      'Transporte': '#57449a', 
      'Hospedagem': '#1f252f', 
      'Passeios': '#d9d7ef', 
      'Outros': '#e8f1f9' 
    };
    const fallbackColors = ['#57449a', '#1f252f', '#d9d7ef', '#e8f1f9'];
    let fallbackIndex = 0;

    expenses.forEach(e => {
      if (e.category === 'Alimentação' || e.category === 'Documentação') return; 
      if (!data[e.category]) data[e.category] = 0;
      data[e.category] += e.amount;
    });
    
    return Object.keys(data).map(key => ({ name: key, value: data[key], color: categoryColors[key] || fallbackColors[fallbackIndex++ % fallbackColors.length] }));
  }, [expenses]);

  const handlePayInstallment = (id, personKey, depositDateStr, amountDeposited) => {
    const item = savings.find(s => s.id === id);
    const personName = personKey === 'gabi' ? 'Gabi' : 'Lisa';
    setSavings(savings.map(s => s.id === id ? { ...s, [personKey]: { status: 'Pago', amountDeposited: amountDeposited, depositDate: depositDateStr } } : s));
    logActivity(`Marcou a parcela de ${item.month} como PAGA para ${personName}.`);
  };

  const handleSaveInstallment = (updatedItem) => {
    setSavings(savings.map(s => s.id === updatedItem.id ? updatedItem : s));
    logActivity(`Atualizou e editou os dados da parcela de ${updatedItem.month}.`);
  };

  const handleAddExpense = (e) => {
    e.preventDefault();
    if (!newExpense.description || !newExpense.amount) return;
    const newExp = { id: Date.now(), ...newExpense, amount: parseFloat(newExpense.amount), date: newExpense.date || new Date().toISOString().split('T')[0] };
    setExpenses([newExp, ...expenses]);
    logActivity(`Adicionou a despesa "${newExp.description}" no valor de ${formatCurrency(newExp.amount)}.`);
    setNewExpense({ description: '', category: 'Alimentação', amount: '', status: 'Pendente', date: '' });
  };

  const handleToggleExpenseStatus = (id) => {
    const exp = expenses.find(e => e.id === id);
    const newStatus = exp.status === 'Pago' ? 'Pendente' : 'Pago';
    setExpenses(expenses.map(e => e.id === id ? { ...e, status: newStatus } : e));
    logActivity(`Alterou o status da despesa "${exp.description}" para ${newStatus}.`);
  };

  const handleAddResearch = (e) => {
    e.preventDefault();
    if (!newRes.text) return;
    const res = {
      id: Date.now(),
      author: currentUser,
      ...newRes,
      value: parseFloat(newRes.value) || 0,
      date: new Date().toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }),
      seenBy: { Gabi: currentUser === 'Gabi', Lisa: currentUser === 'Lisa' },
      comments: []
    };
    setResearches([res, ...researches]);
    logActivity(`Publicou uma nova pesquisa no feed.`);
    setNewRes({ text: '', link: '', value: '', rating: 'Em conta' });
  };

  const toggleSeen = (resId, person) => {
    setResearches(researches.map(r => r.id === resId ? { ...r, seenBy: { ...r.seenBy, [person]: !r.seenBy[person] } } : r));
  };

  const handleAddComment = (resId) => {
    const txt = commentInputs[resId];
    if (!txt) return;
    setResearches(researches.map(r => {
      if (r.id === resId) {
        return { ...r, comments: [...r.comments, { id: Date.now(), author: currentUser, text: txt }] };
      }
      return r;
    }));
    logActivity(`Comentou em uma pesquisa.`);
    setCommentInputs({ ...commentInputs, [resId]: '' });
  };

  const handleAddItinerary = (e) => {
    e.preventDefault();
    if (!newItinerary.title) return;
    const newItem = { id: Date.now(), ...newItinerary };
    setItinerary([...itinerary, newItem].sort((a, b) => {
       if(!a.date || !b.date) return 0;
       return a.date > b.date ? 1 : -1;
    }));
    logActivity(`Adicionou "${newItem.title}" ao roteiro.`);
    setNewItinerary({ title: '', date: '', time: '', description: '' });
  };

  const handleDeleteItinerary = (id) => {
    const item = itinerary.find(i => i.id === id);
    setItinerary(itinerary.filter(i => i.id !== id));
    logActivity(`Removeu "${item.title}" do roteiro.`);
  };

  const startEditItinerary = (item) => {
    setEditingItineraryId(item.id);
    setEditItineraryData({ title: item.title, date: item.date || '', time: item.time || '', description: item.description || '' });
  };

  const saveEditItinerary = (id) => {
    setItinerary(itinerary.map(item => item.id === id ? { ...item, ...editItineraryData } : item).sort((a, b) => {
       if(!a.date || !b.date) return 0;
       return a.date > b.date ? 1 : -1;
    }));
    logActivity(`Editou um item do roteiro.`);
    setEditingItineraryId(null);
  };

  const ResumoView = () => (
    <div className="space-y-4 animate-fade-in max-w-2xl mx-auto pt-2">
      {currentNotifs.length === 0 && (
         <div className="text-center p-12 bg-white rounded-3xl border border-[#d9d7ef]">
            <CheckCircle2 size={48} className="mx-auto text-green-600 mb-4 opacity-80" />
            <h3 className="font-bold text-[#1f252f] text-lg mb-1">Tudo lido!</h3>
            <p className="text-[#1f252f]/60 text-sm">Você não tem novas notificações.</p>
         </div>
      )}
      {currentNotifs.map((notif) => (
        <div key={notif.id} className="bg-white/90 backdrop-blur-md p-5 rounded-[24px] shadow-[0_4px_20px_rgb(0,0,0,0.03)] border border-[#d9d7ef] flex gap-4 items-start relative overflow-hidden transition-transform hover:scale-[1.01]">
          <div className="absolute top-0 left-0 w-1.5 h-full bg-[#57449a]"></div>
          
          {notif.type === 'alert' && notif.text.includes('Atraso') ? (
             <div className="w-10 h-10 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center font-bold text-xl shrink-0">⚠️</div>
          ) : notif.type === 'alert' && notif.text.includes('Vencimento') ? (
             <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center font-bold text-xl shrink-0">⏰</div>
          ) : (
             <div className="w-10 h-10 rounded-2xl bg-[#57449a] text-white flex items-center justify-center font-bold text-lg shrink-0">{notif.user[0] || 'S'}</div>
          )}

          <div className="flex-1">
             <div className="flex justify-between items-center mb-1.5">
                <span className="font-bold text-[#1f252f] text-[15px]">{notif.type === 'alert' ? 'Aviso do Sistema' : notif.user}</span>
                <span className="text-[11px] font-bold text-[#1f252f]/40 flex items-center gap-1 uppercase tracking-wider"><Clock size={12}/> {notif.date}</span>
             </div>
             <p className="text-sm text-[#1f252f]/80 leading-relaxed mb-4">{notif.text}</p>
             <button onClick={() => handleMarkAsRead(notif)} className="text-xs font-bold text-[#57449a] bg-[#e8f1f9] hover:bg-[#d9d7ef] px-4 py-2 rounded-full transition-colors inline-flex items-center gap-1.5">
                <CheckCircle2 size={14}/> Marcar como lido
             </button>
          </div>
        </div>
      ))}
    </div>
  );

  const OverviewView = () => {
    return (
      <div className="space-y-6 animate-fade-in">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-3xl shadow-sm border border-[#d9d7ef]">
            <p className="text-[#1f252f]/60 text-sm font-bold mb-1">Total Guardado</p>
            <h3 className="text-2xl font-bold text-green-600">{formatCurrency(totalSaved)}</h3>
            <div className="flex items-center text-xs text-[#1f252f]/50 mt-2">
              <span className="font-medium">de R$&nbsp;</span>
              <input type="number" value={totalGoal} onChange={(e) => setTotalGoal(Number(e.target.value))} className="w-20 bg-[#e8f1f9] rounded px-1 outline-none focus:ring-1 focus:ring-[#57449a] text-[#1f252f] font-bold py-0.5" />
            </div>
          </div>

          <div className="bg-white p-5 rounded-3xl shadow-sm border border-[#d9d7ef]">
            <p className="text-[#1f252f]/60 text-sm font-bold mb-1">Total de Despesas</p>
            <h3 className="text-2xl font-bold text-[#1f252f]">{formatCurrency(totalExpenses)}</h3>
            <p className="text-xs text-[#1f252f]/50 font-medium mt-2">Estimativa geral</p>
          </div>

          <div className="bg-white p-5 rounded-3xl shadow-sm border border-[#d9d7ef]">
            <p className="text-[#1f252f]/60 text-sm font-bold mb-1">Despesas Pagas</p>
            <h3 className="text-2xl font-bold text-green-600">{formatCurrency(totalPaidExpenses)}</h3>
            <p className="text-xs text-[#1f252f]/50 font-medium mt-2">{((totalPaidExpenses / totalExpenses) * 100 || 0).toFixed(0)}% das despesas</p>
          </div>

          <div className="bg-white p-5 rounded-3xl shadow-sm border border-[#d9d7ef]">
            <p className="text-[#1f252f]/60 text-sm font-bold mb-1">Falta Pagar</p>
            <h3 className="text-2xl font-bold text-red-600">{formatCurrency(totalExpenses - totalPaidExpenses)}</h3>
            <p className="text-xs text-[#1f252f]/50 font-medium mt-2">Custos pendentes</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white p-6 rounded-3xl shadow-sm border border-[#d9d7ef]">
            <h3 className="text-lg font-bold text-[#1f252f] mb-4">Despesas por Categoria</h3>
            <div className="h-64 flex items-center justify-center">
              {expensesByCategory.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={expensesByCategory} cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                      {expensesByCategory.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                    </Pie>
                    <RechartsTooltip formatter={(value) => formatCurrency(value)} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-[#1f252f]/50 text-sm font-medium">Nenhum dado para exibir.</p>
              )}
            </div>
            <div className="flex flex-wrap justify-center gap-3 mt-2">
              {expensesByCategory.map((entry, index) => (
                <div key={index} className="flex items-center text-xs font-bold text-[#1f252f]/80">
                  <span className="w-3 h-3 rounded-full mr-1.5 shadow-sm" style={{ backgroundColor: entry.color, border: entry.color === '#e8f1f9' ? '1px solid #d9d7ef' : 'none' }}></span>{entry.name}
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white p-6 rounded-3xl shadow-sm border border-[#d9d7ef]">
            <h3 className="text-lg font-bold text-[#1f252f] mb-4">Economia vs Tempo</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={savings.map(s => ({ month: s.month, amountDeposited: s.gabi.amountDeposited + s.lisa.amountDeposited, amountExpected: s.amountExpectedTotal }))}>
                  <XAxis dataKey="month" stroke="#1f252f" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#1f252f" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `R$${value}`} />
                  <RechartsTooltip formatter={(value) => formatCurrency(value)} cursor={{fill: '#e8f1f9'}} />
                  <Bar dataKey="amountExpected" name="Meta p/ mês" fill="#d9d7ef" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="amountDeposited" name="Depositado" fill="#22c55e" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-3xl shadow-sm border border-[#d9d7ef]">
          <h3 className="text-lg font-bold text-[#1f252f] mb-4">Análise Financeira</h3>
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 bg-[#e8f1f9] border border-[#d9d7ef] p-4 rounded-2xl">
            <div className="text-sm text-[#1f252f]/80 font-medium">
              Meta Total: <strong className="text-base text-[#1f252f]">{formatCurrency(totalGoal)}</strong> <br/> 
              Despesas (Estimativa): <strong className="text-base text-[#1f252f]">{formatCurrency(totalExpenses)}</strong>
            </div>
            <div className={`text-xl font-extrabold mt-2 sm:mt-0 ${saldo >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              Saldo em Conta: {formatCurrency(saldo)}
            </div>
          </div>
          <p className="text-sm text-[#1f252f]/80 leading-relaxed bg-white border border-[#d9d7ef] p-5 rounded-2xl shadow-sm font-medium">
            {analysisText}
          </p>
        </div>
      </div>
    );
  };

  const SavingsView = () => (
    <div className="space-y-4 animate-fade-in">
      <div className="bg-[#57449a] rounded-3xl p-6 text-white shadow-md">
        <h2 className="text-2xl font-bold mb-2 flex items-center"><Wallet className="mr-2" /> Guardar Dinheiro</h2>
        <p className="text-[#e8f1f9]">Lembrete: Os depósitos devem ser feitos até o dia <strong>27 de cada mês</strong>. Atrasos geram multa (2%) e juros de mora (1% a.m.). Registre e edite a data de cada depósito abaixo.</p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {savings.map((item) => <SavingsCard key={item.id} item={item} handlePayInstallment={handlePayInstallment} handleSaveInstallment={handleSaveInstallment} />)}
      </div>
    </div>
  );

  const ExpensesView = () => {
    const filteredExpenses = expenses.filter(e => expenseFilter === 'Todos' || e.category === expenseFilter);

    return (
      <div className="space-y-6 animate-fade-in">
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-[#d9d7ef]">
          <h2 className="text-xl font-bold text-[#1f252f] mb-6 flex items-center"><Receipt className="mr-2 text-[#57449a]" /> Adicionar Nova Despesa</h2>
          <form onSubmit={handleAddExpense} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="lg:col-span-2">
              <label className="text-xs text-[#1f252f]/70 font-bold mb-1 block">Descrição</label>
              <input type="text" value={newExpense.description} onChange={e => setNewExpense({...newExpense, description: e.target.value})} className="w-full bg-[#e8f1f9] border border-[#d9d7ef] text-[#1f252f] rounded-xl p-3 outline-none focus:border-[#57449a]" placeholder="Ex: Hotel Buenos Aires" />
            </div>
            <div>
              <label className="text-xs text-[#1f252f]/70 font-bold mb-1 block">Categoria</label>
              <select value={newExpense.category} onChange={e => setNewExpense({...newExpense, category: e.target.value})} className="w-full bg-[#e8f1f9] border border-[#d9d7ef] text-[#1f252f] rounded-xl p-3 outline-none focus:border-[#57449a]">
                {['Alimentação', 'Hospedagem', 'Transporte', 'Passeios', 'Documentação', 'Outros'].map(cat => <option key={cat} value={cat}>{cat}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs text-[#1f252f]/70 font-bold mb-1 block">Valor (R$)</label>
              <input type="number" value={newExpense.amount} onChange={e => setNewExpense({...newExpense, amount: e.target.value})} className="w-full bg-[#e8f1f9] border border-[#d9d7ef] text-[#1f252f] rounded-xl p-3 outline-none focus:border-[#57449a]" placeholder="0,00" />
            </div>
            <div className="flex items-end">
              <button type="submit" className="w-full bg-[#57449a] hover:bg-[#45367a] text-white p-3 rounded-xl font-bold flex items-center justify-center transition-transform active:scale-95">
                <Plus size={20} className="mr-1" /> Adicionar
              </button>
            </div>
          </form>
        </div>

        <div className="bg-white p-6 rounded-3xl shadow-sm border border-[#d9d7ef]">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
            <h2 className="text-xl font-bold text-[#1f252f]">Lista de Despesas</h2>
            <div className="flex items-center gap-2 bg-[#e8f1f9] p-2 rounded-xl border border-[#d9d7ef] w-full sm:w-auto">
              <Filter size={16} className="text-[#57449a] ml-2" />
              <select value={expenseFilter} onChange={(e) => setExpenseFilter(e.target.value)} className="bg-transparent border-none text-sm font-bold text-[#1f252f] outline-none pr-4 w-full sm:w-auto">
                <option value="Todos">Todas Categorias</option>
                {['Alimentação', 'Hospedagem', 'Transporte', 'Passeios', 'Documentação', 'Outros'].map(cat => <option key={cat} value={cat}>{cat}</option>)}
              </select>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[600px]">
              <thead>
                <tr className="border-b border-[#d9d7ef]">
                  <th className="pb-3 text-sm font-bold text-[#1f252f]/70">Descrição</th>
                  <th className="pb-3 text-sm font-bold text-[#1f252f]/70">Categoria</th>
                  <th className="pb-3 text-sm font-bold text-[#1f252f]/70">Valor</th>
                  <th className="pb-3 text-sm font-bold text-[#1f252f]/70">Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredExpenses.map((exp) => (
                  <tr key={exp.id} className="border-b border-[#e8f1f9] hover:bg-[#e8f1f9]/50 transition-colors">
                    <td className="py-4 text-sm text-[#1f252f] font-bold">{exp.description}</td>
                    <td className="py-4"><span className="px-3 py-1.5 rounded-full text-xs font-bold bg-[#d9d7ef] text-[#57449a]">{exp.category}</span></td>
                    <td className="py-4 text-sm font-bold text-[#1f252f]">{formatCurrency(exp.amount)}</td>
                    <td className="py-4">
                      <button 
                        onClick={() => handleToggleExpenseStatus(exp.id)}
                        className={`px-3 py-1.5 rounded-full text-xs font-bold transition-transform active:scale-95 cursor-pointer hover:opacity-80 border ${exp.status === 'Pago' ? 'bg-green-100 text-green-700 border-green-200' : 'bg-red-100 text-red-700 border-red-200'}`}
                      >
                        {exp.status}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredExpenses.length === 0 && <div className="py-8 text-center text-[#1f252f]/50 text-sm font-bold">Nenhuma despesa encontrada.</div>}
          </div>
        </div>
      </div>
    );
  };

  const ResearchesView = () => {
    const filteredResearches = researches.filter(r => resFilter === 'Todos' || r.rating === resFilter);

    return (
      <div className="space-y-6 animate-fade-in max-w-2xl mx-auto">
        <div className="bg-white p-5 rounded-3xl shadow-sm border border-[#d9d7ef]">
          <form onSubmit={handleAddResearch} className="flex gap-4">
            <div className="flex-shrink-0">
               <div className="w-12 h-12 rounded-full bg-[#57449a] text-white flex items-center justify-center font-bold text-lg">
                  {currentUser[0]}
               </div>
            </div>
            <div className="flex-1 space-y-3">
              <textarea 
                required 
                value={newRes.text} 
                onChange={e => setNewRes({...newRes, text: e.target.value})} 
                className="w-full bg-transparent text-[#1f252f] text-lg resize-none outline-none placeholder:text-[#1f252f]/40 font-medium" 
                placeholder="O que você achou de interessante?" 
                rows="2"
              />
              
              <div className="grid grid-cols-2 gap-3 pt-3 border-t border-[#d9d7ef]">
                 <div>
                    <input type="url" value={newRes.link} onChange={e => setNewRes({...newRes, link: e.target.value})} className="w-full bg-[#e8f1f9] border border-[#d9d7ef] text-[#1f252f] rounded-lg p-2 text-sm outline-none focus:border-[#57449a]" placeholder="Link (Opcional)" />
                 </div>
                 <div>
                    <input type="number" value={newRes.value} onChange={e => setNewRes({...newRes, value: e.target.value})} className="w-full bg-[#e8f1f9] border border-[#d9d7ef] text-[#1f252f] rounded-lg p-2 text-sm outline-none focus:border-[#57449a]" placeholder="Valor R$ (Opcional)" />
                 </div>
                 <div className="col-span-2 sm:col-span-1">
                    <select value={newRes.rating} onChange={e => setNewRes({...newRes, rating: e.target.value})} className="w-full bg-[#e8f1f9] border border-[#d9d7ef] text-[#1f252f] font-bold rounded-lg p-2 text-sm outline-none focus:border-[#57449a]">
                      <option value="Em conta">💰 Em conta</option>
                      <option value="Justo">⚖️ Justo</option>
                      <option value="Caro">💸 Caro</option>
                    </select>
                 </div>
                 <div className="col-span-2 sm:col-span-1 flex justify-end">
                    <button type="submit" className="bg-[#57449a] hover:bg-[#45367a] text-white px-6 py-2 rounded-full font-bold text-sm transition-transform active:scale-95 shadow-sm">
                      Postar
                    </button>
                 </div>
              </div>
            </div>
          </form>
        </div>

        <div className="flex justify-end mb-4">
          <div className="flex items-center gap-2 bg-white p-2 rounded-full border border-[#d9d7ef] shadow-sm">
            <Filter size={14} className="text-[#57449a] ml-2" />
            <select value={resFilter} onChange={(e) => setResFilter(e.target.value)} className="bg-transparent border-none text-sm text-[#1f252f] outline-none pr-3 font-bold">
              <option value="Todos">Mostrar Tudo</option>
              <option value="Em conta">Em conta</option>
              <option value="Justo">Justo</option>
              <option value="Caro">Caro</option>
            </select>
          </div>
        </div>

        <div className="bg-white rounded-3xl shadow-sm border border-[#d9d7ef] overflow-hidden">
          {filteredResearches.map(res => (
            <div key={res.id} className="border-b border-[#e8f1f9] p-5 hover:bg-[#e8f1f9]/30 transition-colors last:border-0">
              <div className="flex gap-3">
                <div className="flex-shrink-0">
                   <div className="w-12 h-12 rounded-full bg-[#57449a] text-white flex items-center justify-center font-bold text-lg">
                      {res.author[0]}
                   </div>
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-bold text-[#1f252f]">{res.author}</span>
                    <span className="text-[#1f252f]/50 text-sm font-medium">@{res.author.toLowerCase()}</span>
                    <span className="text-[#1f252f]/40 text-sm">· {res.date}</span>
                  </div>
                  
                  <p className="text-[#1f252f] text-[15px] leading-relaxed mb-3 font-medium">{res.text}</p>
                  
                  <div className="flex flex-wrap gap-2 mb-4">
                    {res.value > 0 && <span className="inline-flex items-center text-sm font-bold text-[#1f252f] bg-[#e8f1f9] border border-[#d9d7ef] px-3 py-1.5 rounded-xl">R$ {formatCurrency(res.value).replace('R$', '').trim()}</span>}
                    <span className={`inline-flex items-center text-sm font-bold border px-3 py-1.5 rounded-xl ${res.rating === 'Em conta' ? 'bg-green-50 text-green-700 border-green-200' : res.rating === 'Caro' ? 'bg-red-50 text-red-700 border-red-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>
                      {res.rating}
                    </span>
                    {res.link && <a href={res.link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center text-sm font-bold text-[#57449a] hover:bg-[#d9d7ef] bg-[#e8f1f9] border border-[#d9d7ef] px-3 py-1.5 rounded-xl transition-colors"><ExternalLink size={14} className="mr-1.5"/> Abrir Link</a>}
                  </div>

                  <div className="flex items-center justify-between text-[#1f252f]/60 max-w-sm">
                    <div className="flex items-center gap-1.5 group cursor-pointer" onClick={() => {
                        const input = document.getElementById(`comment-input-${res.id}`);
                        if(input) input.focus();
                    }}>
                      <div className="p-2 rounded-full group-hover:bg-[#d9d7ef] group-hover:text-[#57449a] transition-colors">
                        <MessageCircle size={18} />
                      </div>
                      <span className="text-sm font-bold group-hover:text-[#57449a] transition-colors">{res.comments.length}</span>
                    </div>

                    <div className="flex gap-4">
                      <div 
                        className={`flex items-center gap-1.5 cursor-pointer group ${res.seenBy.Gabi ? 'text-[#57449a]' : ''}`}
                        onClick={() => toggleSeen(res.id, 'Gabi')}
                      >
                        <div className={`p-2 rounded-full transition-colors ${res.seenBy.Gabi ? 'bg-[#d9d7ef]' : 'group-hover:bg-[#d9d7ef] group-hover:text-[#57449a]'}`}>
                          {res.seenBy.Gabi ? <CheckCircle2 size={18} /> : <Eye size={18} />}
                        </div>
                        <span className="text-xs font-bold">Gabi</span>
                      </div>
                      
                      <div 
                        className={`flex items-center gap-1.5 cursor-pointer group ${res.seenBy.Lisa ? 'text-[#57449a]' : ''}`}
                        onClick={() => toggleSeen(res.id, 'Lisa')}
                      >
                        <div className={`p-2 rounded-full transition-colors ${res.seenBy.Lisa ? 'bg-[#d9d7ef]' : 'group-hover:bg-[#d9d7ef] group-hover:text-[#57449a]'}`}>
                          {res.seenBy.Lisa ? <CheckCircle2 size={18} /> : <Eye size={18} />}
                        </div>
                        <span className="text-xs font-bold">Lisa</span>
                      </div>
                    </div>
                  </div>

                  {(res.comments.length > 0 || commentInputs[res.id] !== undefined) && (
                    <div className="mt-4 pt-4 border-t border-[#d9d7ef] space-y-3">
                      {res.comments.map(c => (
                        <div key={c.id} className="flex gap-2">
                          <div className="w-8 h-8 rounded-full bg-[#d9d7ef] flex items-center justify-center font-bold text-[#57449a] text-xs shrink-0">{c.author[0]}</div>
                          <div className="bg-[#e8f1f9] p-3 rounded-2xl rounded-tl-none border border-[#d9d7ef] flex-1">
                            <strong className="text-[#1f252f] text-xs block mb-0.5">{c.author}</strong>
                            <p className="text-[#1f252f]/80 font-medium text-sm">{c.text}</p>
                          </div>
                        </div>
                      ))}
                      
                      <div className="flex gap-2 mt-2">
                        <div className="w-8 h-8 rounded-full bg-[#57449a] text-white flex items-center justify-center font-bold text-xs shrink-0">{currentUser[0]}</div>
                        <input 
                          id={`comment-input-${res.id}`}
                          type="text" 
                          value={commentInputs[res.id] || ''} 
                          onChange={e => setCommentInputs({...commentInputs, [res.id]: e.target.value})} 
                          onKeyDown={e => e.key === 'Enter' && handleAddComment(res.id)} 
                          placeholder="Responda essa pesquisa..." 
                          className="flex-1 bg-[#e8f1f9] border border-[#d9d7ef] text-sm font-medium text-[#1f252f] rounded-full px-4 outline-none focus:border-[#57449a] focus:bg-white transition-colors" 
                        />
                        <button onClick={() => handleAddComment(res.id)} className="bg-[#57449a] hover:bg-[#45367a] text-white font-bold px-4 rounded-full text-sm transition-colors shadow-sm hidden sm:block">Enviar</button>
                      </div>
                    </div>
                  )}

                </div>
              </div>
            </div>
          ))}
          {filteredResearches.length === 0 && <div className="text-center text-[#1f252f]/50 font-bold text-sm py-12">Nenhuma pesquisa no feed.</div>}
        </div>
      </div>
    );
  };

  const ItineraryView = () => (
    <div className="space-y-6 animate-fade-in">
      <div className="bg-white p-6 rounded-3xl shadow-sm border border-[#d9d7ef]">
        <h2 className="text-xl font-bold text-[#1f252f] mb-4 flex items-center"><Map className="mr-2 text-[#57449a]" /> Novo Item no Roteiro</h2>
        <form onSubmit={handleAddItinerary} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="lg:col-span-2">
            <label className="text-xs text-[#1f252f]/70 font-bold mb-1 block">Dia / Título</label>
            <input type="text" required value={newItinerary.title} onChange={e => setNewItinerary({...newItinerary, title: e.target.value})} className="w-full bg-[#e8f1f9] border border-[#d9d7ef] text-[#1f252f] rounded-xl p-3 outline-none focus:border-[#57449a]" placeholder="Ex: Dia 1: Chegada em Santiago" />
          </div>
          <div>
            <label className="text-xs text-[#1f252f]/70 font-bold mb-1 block">Data</label>
            <input type="date" value={newItinerary.date} onChange={e => setNewItinerary({...newItinerary, date: e.target.value})} className="w-full bg-[#e8f1f9] border border-[#d9d7ef] text-[#1f252f] rounded-xl p-3 outline-none focus:border-[#57449a]" />
          </div>
          <div>
            <label className="text-xs text-[#1f252f]/70 font-bold mb-1 block">Hora</label>
            <input type="time" value={newItinerary.time} onChange={e => setNewItinerary({...newItinerary, time: e.target.value})} className="w-full bg-[#e8f1f9] border border-[#d9d7ef] text-[#1f252f] rounded-xl p-3 outline-none focus:border-[#57449a]" />
          </div>
          <div className="lg:col-span-3">
            <label className="text-xs text-[#1f252f]/70 font-bold mb-1 block">Descrição do que fazer</label>
            <input type="text" value={newItinerary.description} onChange={e => setNewItinerary({...newItinerary, description: e.target.value})} className="w-full bg-[#e8f1f9] border border-[#d9d7ef] text-[#1f252f] rounded-xl p-3 outline-none focus:border-[#57449a]" placeholder="Ex: Check-in no hotel e jantar..." />
          </div>
          <div className="flex items-end">
            <button type="submit" className="w-full bg-[#57449a] hover:bg-[#45367a] text-white p-3 rounded-xl font-bold flex items-center justify-center transition-transform active:scale-95 shadow-sm">
              <Plus size={20} className="mr-1" /> Adicionar
            </button>
          </div>
        </form>
      </div>

      <div className="bg-white p-6 rounded-3xl shadow-sm border border-[#d9d7ef]">
        <h2 className="text-xl font-bold text-[#1f252f] mb-6 flex items-center"><Map className="mr-2 text-[#57449a]" /> Roteiro Planejado</h2>
        <div className="relative border-l-2 border-[#57449a] ml-3 md:ml-4 space-y-8">
          {itinerary.length === 0 ? (
             <div className="pl-6 md:pl-8 text-[#1f252f]/50 font-bold text-sm">Nenhum item adicionado ao roteiro ainda.</div>
          ) : itinerary.map((item, idx) => (
            <div key={item.id} className="relative pl-6 md:pl-8 group">
              <span className={`absolute -left-[11px] top-1 w-5 h-5 rounded-full ${idx === 0 ? 'bg-[#57449a]' : 'bg-[#d9d7ef]'} border-4 border-white shadow-sm`}></span>
              
              {editingItineraryId === item.id ? (
                 <div className="bg-[#e8f1f9] p-4 rounded-xl border border-[#d9d7ef] space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                       <input type="text" value={editItineraryData.title} onChange={e => setEditItineraryData({...editItineraryData, title: e.target.value})} className="sm:col-span-3 bg-white border border-[#d9d7ef] text-sm text-[#1f252f] rounded-lg p-2 outline-none focus:border-[#57449a]" placeholder="Título" />
                       <input type="date" value={editItineraryData.date} onChange={e => setEditItineraryData({...editItineraryData, date: e.target.value})} className="bg-white border border-[#d9d7ef] text-sm text-[#1f252f] rounded-lg p-2 outline-none focus:border-[#57449a]" />
                       <input type="time" value={editItineraryData.time} onChange={e => setEditItineraryData({...editItineraryData, time: e.target.value})} className="bg-white border border-[#d9d7ef] text-sm text-[#1f252f] rounded-lg p-2 outline-none focus:border-[#57449a]" />
                       <input type="text" value={editItineraryData.description} onChange={e => setEditItineraryData({...editItineraryData, description: e.target.value})} className="sm:col-span-3 bg-white border border-[#d9d7ef] text-sm text-[#1f252f] rounded-lg p-2 outline-none focus:border-[#57449a]" placeholder="Descrição" />
                    </div>
                    <div className="flex gap-2 justify-end mt-2">
                       <button onClick={() => setEditingItineraryId(null)} className="p-2 text-[#1f252f]/50 hover:bg-[#d9d7ef] rounded-lg transition-colors" title="Cancelar"><X size={16} /></button>
                       <button onClick={() => saveEditItinerary(item.id)} className="px-3 py-2 bg-[#57449a] hover:bg-[#45367a] text-white rounded-lg flex items-center gap-1 text-sm font-bold transition-colors"><Save size={16} /> Salvar</button>
                    </div>
                 </div>
              ) : (
                <div className="pr-10">
                  <div className="flex justify-between items-start">
                    <h3 className="font-bold text-[#1f252f] text-lg">{item.title}</h3>
                    
                    <div className="absolute right-0 top-0 opacity-100 md:opacity-0 group-hover:opacity-100 transition-opacity flex gap-1 bg-white pl-2">
                      <button onClick={() => startEditItinerary(item)} className="p-1.5 text-[#57449a] hover:bg-[#e8f1f9] rounded-md transition-colors" title="Editar"><Pencil size={16} /></button>
                      <button onClick={() => handleDeleteItinerary(item.id)} className="p-1.5 text-red-500 hover:bg-red-50 rounded-md transition-colors" title="Excluir"><Trash2 size={16} /></button>
                    </div>
                  </div>
                  {(item.date || item.time) && (
                    <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#1f252f]/70 mb-1 mt-0.5">
                      {item.date && <span className="bg-[#e8f1f9] px-2 py-0.5 rounded flex items-center gap-1"><Calendar size={12}/> {new Date(item.date + 'T12:00:00').toLocaleDateString('pt-BR')}</span>}
                      {item.time && <span className="bg-[#e8f1f9] px-2 py-0.5 rounded flex items-center gap-1"><Clock size={12}/> {item.time}</span>}
                    </div>
                  )}
                  <p className="text-sm text-[#1f252f]/80 mt-1 leading-relaxed font-medium">{item.description}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-[#e8f1f9] flex items-center justify-center p-4 selection:bg-[#d9d7ef] selection:text-[#1f252f] font-sans">
        <div className="bg-white p-8 sm:p-10 rounded-3xl shadow-xl w-full max-w-md border border-[#d9d7ef] animate-fade-in relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-2 bg-[#57449a]"></div>
          
          <div className="text-center mb-8">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1f252f] mb-2">Chile/Argentina 27!</h1>
            <p className="text-[#1f252f]/60 text-sm font-bold">Acesse o painel colaborativo</p>
          </div>

          {loginStep === 'choose' ? (
            <div className="space-y-4">
              <p className="text-center text-sm font-bold text-[#1f252f]/80 mb-4">Quem é você?</p>
              <button onClick={() => { setSelectedUser('Gabi'); setLoginStep('password'); }} className="w-full flex items-center justify-between bg-[#e8f1f9] hover:bg-[#d9d7ef] border border-[#d9d7ef] p-4 rounded-2xl transition-colors group">
                 <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-[#57449a] text-white flex items-center justify-center font-bold text-lg">G</div>
                    <span className="font-bold text-[#1f252f] text-lg">Sou a Gabi</span>
                 </div>
                 <User className="text-[#57449a]/50 group-hover:text-[#57449a] transition-colors" size={20} />
              </button>
              <button onClick={() => { setSelectedUser('Lisa'); setLoginStep('password'); }} className="w-full flex items-center justify-between bg-[#e8f1f9] hover:bg-[#d9d7ef] border border-[#d9d7ef] p-4 rounded-2xl transition-colors group">
                 <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-[#57449a] text-white flex items-center justify-center font-bold text-lg">L</div>
                    <span className="font-bold text-[#1f252f] text-lg">Sou a Lisa</span>
                 </div>
                 <User className="text-[#57449a]/50 group-hover:text-[#57449a] transition-colors" size={20} />
              </button>
            </div>
          ) : (
            <form onSubmit={handleLoginSubmit} className="space-y-5 animate-fade-in">
              <div className="flex items-center justify-center gap-3 mb-6">
                <div className="w-12 h-12 rounded-full bg-[#57449a] text-white flex items-center justify-center font-bold text-xl">{selectedUser[0]}</div>
                <div className="text-left">
                   <p className="text-xs text-[#1f252f]/50 uppercase font-bold tracking-wider">Acessando como</p>
                   <p className="font-bold text-[#1f252f] text-lg">{selectedUser}</p>
                </div>
              </div>
              
              <div>
                <label className="text-sm text-[#1f252f]/80 font-bold mb-2 block">Senha de Acesso</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-[#57449a]/50" size={18} />
                  <input 
                    type="password" 
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    autoFocus
                    className="w-full bg-[#e8f1f9] border border-[#d9d7ef] text-[#1f252f] rounded-xl py-3 pl-10 pr-4 outline-none focus:border-[#57449a] focus:ring-1 focus:ring-[#57449a] transition-shadow font-bold" 
                    placeholder="Digite sua senha..." 
                  />
                </div>
                {loginError && <p className="text-red-500 text-xs mt-2 font-bold flex items-center gap-1"><Heart size={12} className="rotate-180"/> {loginError}</p>}
              </div>

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => { setLoginStep('choose'); setPasswordInput(''); setLoginError(''); }} className="px-5 py-3 rounded-xl font-bold text-[#1f252f] bg-[#d9d7ef] hover:bg-[#d9d7ef]/80 transition-colors">Voltar</button>
                <button type="submit" className="flex-1 bg-[#57449a] hover:bg-[#45367a] text-white font-bold py-3 rounded-xl transition-transform active:scale-95 shadow-sm">Entrar no Painel</button>
              </div>
            </form>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#e8f1f9] font-sans pb-20 selection:bg-[#d9d7ef] selection:text-[#1f252f]">
      <header className="bg-white p-6 md:p-8 relative z-40 border-b border-[#d9d7ef] shadow-sm">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="flex-1 w-full">
            <h1 className="text-3xl md:text-4xl font-extrabold flex items-center gap-3 tracking-tight text-[#1f252f]">
              Chile/Argentina 27!
            </h1>
            <div className="mt-3">
              {isEditingQuote ? (
                 <div className="flex gap-2 items-center animate-fade-in w-full max-w-md">
                   <input 
                     type="text" 
                     value={tempQuote} 
                     onChange={e => setTempQuote(e.target.value)} 
                     className="bg-[#e8f1f9] border border-[#d9d7ef] text-[#1f252f] text-sm font-medium rounded-lg px-3 py-2 flex-1 outline-none focus:border-[#57449a]" 
                     autoFocus 
                     onKeyDown={e => { if (e.key === 'Enter') { setQuote({ text: tempQuote, lastEditedBy: currentUser }); setIsEditingQuote(false); logActivity('Alterou a frase inspiradora.'); } }}
                   />
                   <button onClick={() => { setQuote({ text: tempQuote, lastEditedBy: currentUser }); setIsEditingQuote(false); logActivity('Alterou a frase inspiradora.'); }} className="bg-[#57449a] text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-[#45367a] transition-colors">Salvar</button>
                 </div>
              ) : (
                 <div className="group cursor-pointer inline-flex flex-wrap items-center gap-2" onClick={() => { setTempQuote(quote.text); setIsEditingQuote(true); }}>
                   <span className="text-sm text-[#57449a] italic font-bold">"{quote.text}"</span>
                   <span className="text-[10px] font-bold text-[#1f252f]/60 bg-[#e8f1f9] border border-[#d9d7ef] px-2 py-0.5 rounded-full group-hover:bg-[#d9d7ef] transition-colors flex items-center gap-1"><Pencil size={10}/> Editado por {quote.lastEditedBy}</span>
                 </div>
              )}
            </div>
          </div>
          
          <div className="flex items-center gap-4 mt-2 md:mt-0">
             <div className="flex items-center gap-3 pl-4 border-l-2 border-[#d9d7ef]">
                <div className="text-right hidden sm:block">
                   <p className="text-[10px] uppercase font-bold text-[#1f252f]/50 tracking-wider">Logada como</p>
                   <p className="font-bold text-sm text-[#1f252f] leading-none">{currentUser}</p>
                </div>
                <div className="w-10 h-10 rounded-full bg-[#57449a] text-white flex items-center justify-center font-bold shadow-sm">{currentUser[0]}</div>
                <button onClick={handleLogout} className="p-2 text-[#1f252f]/40 hover:text-red-600 hover:bg-red-50 rounded-full transition-colors ml-1" title="Sair">
                   <LogOut size={20} />
                </button>
             </div>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 md:px-6 mt-8">
        <div className="flex overflow-x-auto space-x-2 md:space-x-4 pb-2 scrollbar-hide mb-6 border-b border-[#d9d7ef]">
          {[
            { id: 'resumo', label: 'Resumo / Alertas', icon: <Bell size={16}/> },
            { id: 'overview', label: 'Visão Geral' },
            { id: 'savings', label: 'Guardar R$' },
            { id: 'expenses', label: 'Despesas' },
            { id: 'researches', label: 'Pesquisas (Feed)' },
            { id: 'itinerary', label: 'Roteiro' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-5 py-3 rounded-t-2xl font-bold whitespace-nowrap transition-all duration-300 flex items-center gap-2 ${activeTab === tab.id ? 'bg-white text-[#57449a] border-t-2 border-l border-r border-[#d9d7ef] shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] relative top-[1px]' : 'text-[#1f252f]/60 hover:text-[#57449a] hover:bg-white/50 border border-transparent'}`}
            >
              {tab.icon && tab.icon}
              {tab.label}
              {tab.id === 'resumo' && currentNotifs.length > 0 && <span className="w-5 h-5 rounded-full bg-red-600 text-white text-[10px] flex items-center justify-center ml-1 font-bold">{currentNotifs.length}</span>}
            </button>
          ))}
        </div>

        <div className="min-h-[500px]">
          {activeTab === 'resumo' && <ResumoView />}
          {activeTab === 'overview' && <OverviewView />}
          {activeTab === 'savings' && <SavingsView />}
          {activeTab === 'expenses' && <ExpensesView />}
          {activeTab === 'researches' && <ResearchesView />}
          {activeTab === 'itinerary' && <ItineraryView />}
        </div>
      </div>
    </div>
  );
}