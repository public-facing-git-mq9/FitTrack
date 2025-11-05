import { useState } from "react";
import { Share2, MessageCircle, Instagram, Send, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useAnonymousTracking } from "@/hooks/useAnonymousTracking";

interface ShareButtonProps {
  sessionToken: string;
}

export const ShareButton = ({ sessionToken }: ShareButtonProps) => {
  const [open, setOpen] = useState(false);
  const { anonymousId } = useAnonymousTracking();

  const trackShareClick = async (method: string) => {
    await supabase.from('share_click_tracking').insert([{
      anonymous_id: anonymousId,
      session_token: sessionToken,
      share_method: method
    }]);
    
    // Calculate statistics after tracking
    await supabase.rpc('calculate_statistics_with_outlier_removal');
  };

  const getShareUrl = (method: string) => {
    const baseUrl = window.location.origin + window.location.pathname;
    return `${baseUrl}?ref=${sessionToken}&method=${method}`;
  };

  const handleShare = async (method: 'messages' | 'instagram' | 'snapchat' | 'email') => {
    // Track the click
    await trackShareClick(method);
    
    const shareUrl = getShareUrl(method);
    const shareText = "Check out ClaimThisSite!";

    switch (method) {
      case 'messages':
        window.open(`sms:?&body=${encodeURIComponent(shareText + ' ' + shareUrl)}`, '_blank');
        break;
      case 'instagram':
        // Instagram doesn't support direct URL sharing, copy to clipboard instead
        navigator.clipboard.writeText(shareUrl);
        alert('Link copied to clipboard! Share it in your Instagram story or bio.');
        break;
      case 'snapchat':
        // Snapchat Web doesn't have a share URL scheme, copy to clipboard
        navigator.clipboard.writeText(shareUrl);
        alert('Link copied to clipboard! Share it on Snapchat.');
        break;
      case 'email':
        window.open(
          `mailto:?subject=${encodeURIComponent('Check out ClaimThisSite')}&body=${encodeURIComponent(shareText + '\n\n' + shareUrl)}`,
          '_blank'
        );
        break;
    }
    
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button 
          className="gap-2 bg-[hsl(var(--pastel-red))] border-2 border-black text-black hover:bg-[hsl(var(--pastel-red))]/90 transition-all duration-300 shadow-lg hover:shadow-xl relative overflow-hidden before:absolute before:top-0 before:left-[-150%] before:w-[50%] before:h-full before:bg-gradient-to-r before:from-transparent before:via-white/40 before:to-transparent before:skew-x-[-20deg] before:animate-[shine_4s_ease-in-out_infinite]"
        >
          <Share2 className="h-4 w-4" />
          Share
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md bg-[hsl(var(--modal-bg))] border-2 border-black">
        <DialogHeader>
          <DialogTitle className="text-[hsl(var(--modal-header))] text-2xl font-bold">Share this site</DialogTitle>
          <DialogDescription className="text-[hsl(var(--modal-subheader))] font-semibold text-base">
            Choose how you'd like to share
          </DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-4 py-4">
          <Button
            onClick={() => handleShare('messages')}
            variant="outline"
            className="flex flex-col gap-2 h-24 border-2 border-black hover:bg-[hsl(var(--pastel-red))]/30 hover:scale-105 transition-all duration-200"
          >
            <MessageCircle className="h-6 w-6" />
            <span>Messages</span>
          </Button>
          <Button
            onClick={() => handleShare('instagram')}
            variant="outline"
            className="flex flex-col gap-2 h-24 border-2 border-black hover:bg-[hsl(var(--pastel-red))]/30 hover:scale-105 transition-all duration-200"
          >
            <Instagram className="h-6 w-6" />
            <span>Instagram</span>
          </Button>
          <Button
            onClick={() => handleShare('snapchat')}
            variant="outline"
            className="flex flex-col gap-2 h-24 border-2 border-black hover:bg-[hsl(var(--pastel-red))]/30 hover:scale-105 transition-all duration-200"
          >
            <Send className="h-6 w-6" />
            <span>Snapchat</span>
          </Button>
          <Button
            onClick={() => handleShare('email')}
            variant="outline"
            className="flex flex-col gap-2 h-24 border-2 border-black hover:bg-[hsl(var(--pastel-red))]/30 hover:scale-105 transition-all duration-200"
          >
            <Mail className="h-6 w-6" />
            <span>Email</span>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
