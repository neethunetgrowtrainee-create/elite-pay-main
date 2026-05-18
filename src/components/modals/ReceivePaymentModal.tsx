import { X, Copy, QrCode, Download, Link2, Check } from 'lucide-react'
import { useState } from 'react'
import { cn } from '@/lib/utils'
import toast from 'react-hot-toast'

interface ReceivePaymentModalProps {
  isOpen: boolean
  onClose: () => void
  paymentLinkUrl: string
  title: string
}

export function ReceivePaymentModal({ isOpen, onClose, paymentLinkUrl, title }: ReceivePaymentModalProps) {
  const [downloadingQr, setDownloadingQr] = useState(false)
  const [showCopySuccess, setShowCopySuccess] = useState(false)

  if (!isOpen) return null

  const qrImageUrl = (dataUrl: string, size: number) =>
    `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encodeURIComponent(dataUrl)}`

  const copyLink = async () => {
    if (!paymentLinkUrl) return
    await navigator.clipboard.writeText(paymentLinkUrl)
    setShowCopySuccess(true)
    setTimeout(() => setShowCopySuccess(false), 2000)
    toast.success('Link copied successfully')
  }

  const downloadQr = async () => {
    if (!paymentLinkUrl) return
    setDownloadingQr(true)
    try {
      const serverUrl = qrImageUrl(paymentLinkUrl, 600)
      const res = await fetch(serverUrl)
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `elitepay_qr.png`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
    } catch (e) {
      window.open(qrImageUrl(paymentLinkUrl, 600), '_blank', 'noopener,noreferrer')
    } finally {
      setDownloadingQr(false)
    }
  }

  return (
    <>
      <div 
        className="fixed inset-0 bg-black/60 backdrop-blur-md z-[120] animate-fade-in"
        onClick={onClose}
      />
      <div className="fixed inset-0 z-[130] flex items-center justify-center p-4 pointer-events-none">
        <div className="w-full max-w-sm glass-card bg-[#060818] border-white/10 shadow-3xl animate-scale-in pointer-events-auto overflow-hidden relative">
           {/* Top abstract glow */}
           <div className="absolute top-0 left-1/2 -translate-x-1/2 w-40 h-40 bg-brand-500/20 rounded-full blur-3xl pointer-events-none" />

           <div className="relative z-10">
              <div className="flex items-center justify-between px-6 py-5 border-b border-white/5">
                <div className="flex items-center gap-2">
                   <div className="w-8 h-8 rounded-lg bg-brand-500/10 flex items-center justify-center">
                      <QrCode className="w-4 h-4 text-brand-500" />
                   </div>
                   <h2 className="text-base font-black text-white tracking-tight">Receive Payment</h2>
                </div>
                <button 
                  onClick={onClose}
                  className="p-2 -mr-2 rounded-xl text-surface-500 hover:text-white transition-colors active:scale-90"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 flex flex-col items-center gap-6">
                 {/* QR CODE PREVIEW */}
                 <div className="relative p-4 rounded-3xl bg-white shadow-2xl">
                    <img 
                      src={qrImageUrl(paymentLinkUrl, 240)} 
                      alt="QR Code" 
                      className="w-40 h-40 rounded-xl"
                    />
                 </div>

                 <div className="w-full text-center space-y-1">
                    <p className="text-xs font-black text-brand-400 tracking-widest uppercase">{title}</p>
                    <p className="text-[10px] text-surface-500 font-medium">Scan this QR code to accept payment rapidly</p>
                 </div>

                 {/* LINK DISPLAY */}
                 <div className="w-full bg-white/5 border border-white/5 p-4 rounded-2xl flex flex-col gap-3">
                    <div className="flex items-center gap-3">
                       <Link2 className="w-4 h-4 text-surface-500" />
                       <p className="text-xs font-mono text-white truncate flex-1">{paymentLinkUrl}</p>
                    </div>
                    <div className="flex gap-2">
                       <button 
                        onClick={copyLink}
                        className="flex-1 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-[10px] font-black tracking-widest transition-all active:scale-95 flex items-center justify-center gap-2"
                       >
                          {showCopySuccess ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                          {showCopySuccess ? 'Copied!' : 'Copy Link'}
                       </button>
                       <button 
                        onClick={downloadQr}
                        className="px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white text-[10px] font-black tracking-widest transition-all active:scale-95 flex items-center justify-center"
                       >
                          <Download className="w-4 h-4" />
                       </button>
                    </div>
                 </div>
              </div>

              <div className="p-4 bg-white/[0.02] border-t border-white/5 text-center">
                 <p className="text-[10px] text-surface-500 font-medium italic">ElitePayX Secure Processing</p>
              </div>
           </div>
        </div>
      </div>
    </>
  )
}
