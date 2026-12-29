// Live TV / Sports features modelled on Nuvio+IPTV by homelessbrian (GPL-3.0) — see docs/livetv-module.md
// The live player. Transitions touch opacity only, and nothing is blurred: both cost a TV or phone
// frames while it decodes video.
export const liveStyles = `
.ltv .ltv-page{display:contents}
.ltv .ltv-page.is-behind{visibility:hidden}
.ltv .lpl{position:fixed;z-index:2000;top:0;right:0;bottom:0;left:0;overflow:hidden;background:#000;color:#fff;outline:0;touch-action:manipulation;user-select:none;-webkit-user-select:none;--m-raised:rgba(255,255,255,.14);--m-live:#ff5a5f}
.ltv .lpl.is-quiet{cursor:none}
.ltv .lpl video{position:absolute;top:0;left:0;width:100%;height:100%;object-fit:contain;background:#000}
.ltv .lpl-top{position:absolute;top:env(safe-area-inset-top,0);left:env(safe-area-inset-left,0);display:flex;align-items:center;padding:18px 20px}
.ltv .lpl-top b{margin-left:14px;font-size:17px}
.ltv .lpl-bar{position:absolute;right:0;bottom:0;left:0;padding:70px max(40px,env(safe-area-inset-right,0px)) calc(18px + env(safe-area-inset-bottom,0px)) max(40px,env(safe-area-inset-left,0px));background:linear-gradient(transparent,rgba(10,10,12,.72) 45%,rgba(10,10,12,.94));animation:lpl-in .16s}
.ltv .lpl-bar.is-banner{pointer-events:none}
@keyframes lpl-in{from{opacity:0}}
.ltv .lpl-id{display:flex;align-items:center}
.ltv .lpl .ltv-logo{width:58px;height:42px;margin-right:14px;background:rgba(255,255,255,.1)}
.ltv .lpl-id>div:nth-child(2){flex:1;min-width:0}
.ltv .lpl-id b{display:block;font-size:19px;font-weight:700}
.ltv .lpl-id p,.ltv .lpl-next{color:rgba(255,255,255,.72);font-size:15px}
.ltv .lpl-id b,.ltv .lpl-id p,.ltv .lpl-next{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.ltv .lpl-tags{flex:none;display:flex;align-items:center;margin-left:16px}
.ltv .lpl-tags>*+*{margin-left:8px}
.ltv .lpl-tags time{margin-left:14px;font-size:16px;font-weight:600}
.ltv .lpl .mtv-tag{padding:3px 8px;font-size:12px}
.ltv .lpl-line{display:flex;align-items:center;margin-top:12px}
.ltv .lpl-line .ltv-bar{flex:1;height:5px;margin:0}
.ltv .lpl .ltv-bar i{background:rgba(255,255,255,.86)}
.ltv .lpl-line small{flex:none;margin-left:12px;font-size:13px;color:rgba(255,255,255,.72)}
.ltv .lpl-next{margin-top:8px;font-size:13.5px}
.ltv .lpl-controls{display:flex;align-items:center;margin-top:14px}
.ltv .lpl-controls>*+*{margin-left:8px}
.ltv .lpl-gap{flex:1}
.ltv .lpl-btn{flex:none;display:flex;align-items:center;justify-content:center;min-width:44px;height:44px;padding:0 12px;border-radius:22px;background:rgba(255,255,255,.12);font-size:14.5px;font-weight:600;white-space:nowrap}
.ltv .lpl-btn svg+span{margin-left:8px}
.ltv .lpl-btn:hover{background:rgba(255,255,255,.26)}
.ltv .lpl button:focus-visible{background:#fff;color:#111;box-shadow:none}
.ltv .lpl-btn.is-live{background:#d92d33}
.ltv .lpl-volume{width:96px;accent-color:#fff}
.ltv .lpl-ring{position:absolute;top:50%;left:50%;width:52px;height:52px;margin:-26px;border:4px solid rgba(255,255,255,.2);border-top-color:#fff;border-radius:50%;animation:lpl-spin .9s linear infinite;pointer-events:none}
@keyframes lpl-spin{to{transform:rotate(1turn)}}
.ltv .lpl-start{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;padding:24px 30px;border-radius:24px;background:rgba(20,20,22,.86);font-weight:600}
.ltv .lpl-error{position:absolute;top:42%;left:50%;width:min(480px,88vw);transform:translate(-50%,-50%);text-align:center}
.ltv .lpl-error b{font-size:24px}
.ltv .lpl-error p{margin:8px 0 18px;color:rgba(255,255,255,.76)}
.ltv .lpl-error button{min-height:44px;margin:0 5px 8px;padding:0 18px;border-radius:22px;background:rgba(255,255,255,.16);font-weight:600}
.ltv .lpl-digits{position:absolute;top:28px;right:28px;padding:10px 22px;border-radius:10px;background:rgba(0,0,0,.7);font-size:40px;font-weight:700;line-height:1.1;text-align:right}
.ltv .lpl-digits small{display:block;max-width:300px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:16px;font-weight:600}
.ltv .lpl-notice{position:absolute;top:28px;left:50%;max-width:80vw;transform:translateX(-50%);padding:10px 18px;border-radius:20px;background:rgba(0,0,0,.78);font-size:15px}
.ltv .lpl-panel{position:absolute;top:0;right:0;bottom:0;display:flex;flex-direction:column;width:min(430px,100%);padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) 0;background:rgba(22,22,24,.96);animation:lpl-in .16s}
.ltv .lpl-panel header{flex:none;display:flex;align-items:center;padding:18px 18px 10px 22px}
.ltv .lpl-panel h2{flex:1;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:21px}
.ltv .lpl-panel header button:first-child{margin-right:12px}
.ltv .lpl-scroll{position:relative;flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:4px 12px 20px}
.ltv .lpl-scroll>p{padding:12px 14px;color:rgba(255,255,255,.72)}
.ltv .lpl .mtv-item:focus-visible small,.ltv .lpl .mtv-item:focus-visible svg,.ltv .lpl-row:focus-visible small{color:inherit}
.ltv .lpl-group{flex:none;position:relative;display:flex;align-items:center;height:44px;margin:0 18px 8px;padding:0 16px;border-radius:22px;background:rgba(255,255,255,.12);font-weight:600}
.ltv .lpl-group:focus-within{box-shadow:0 0 0 2px #fff}
.ltv .lpl-group span{flex:1;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.ltv .lpl-group small{margin:0 10px;color:rgba(255,255,255,.6)}
.ltv .lpl-group select{position:absolute;top:0;left:0;width:100%;height:100%;opacity:0;font-size:16px;cursor:pointer}
.ltv .lpl .lpl-row{display:flex;align-items:center;width:100%;min-height:64px;padding:8px 10px;border-radius:12px}
.ltv .lpl .lpl-row:hover,.ltv .lpl .lpl-row[aria-current]{background:rgba(255,255,255,.1)}
.ltv .lpl .lpl-row:focus-visible{background:#fff}
.ltv .lpl .lpl-row:focus-visible .ltv-logo{background:#333;color:#fff}
.ltv .lpl .lpl-row:focus-visible .ltv-bar{background:rgba(0,0,0,.2)}
.ltv .lpl .lpl-row:focus-visible .ltv-bar i{background:#111}
.ltv .lpl-row>span:nth-child(2){flex:1;min-width:0}
.ltv .lpl-row b,.ltv .lpl-row small{display:block;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.ltv .lpl-row small{font-size:13px;color:rgba(255,255,255,.7)}
.ltv .lpl-row em{flex:none;margin-left:10px;font-size:11px;font-style:normal;font-weight:700}
@media (max-width:900px){.ltv .lpl-controls .lpl-btn svg+span{display:none}}
@media (max-width:640px){
.ltv .lpl-bar{padding-right:max(14px,env(safe-area-inset-right,0px));padding-left:max(14px,env(safe-area-inset-left,0px))}
.ltv .lpl-controls .is-extra{display:none}
.ltv .lpl-controls>*+*{margin-left:4px}
.ltv .lpl-gap{margin:0!important}
.ltv .lpl-controls .lpl-btn{flex:0 1 44px;min-width:0;padding:0 6px}
.ltv .lpl-controls .is-live{flex:none;padding:0 10px}
.ltv .lpl-tags time{display:none}
.ltv .lpl-tags{margin-left:10px;flex-direction:column;align-items:flex-end}
.ltv .lpl-tags>*+*{margin:4px 0 0}
}
@media (max-height:560px){.ltv .lpl-next{display:none}.ltv .lpl-bar{padding-top:40px}}
@media (prefers-reduced-motion:reduce){.ltv .lpl-bar,.ltv .lpl-panel{animation:none}}
`;
