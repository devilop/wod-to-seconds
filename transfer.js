// Keep the user gesture: prepare and share synchronously, with one attachment only.
export function shareTimer(device,{json,filename},appleMobile){
  const types=appleMobile?['','application/octet-stream']:['application/octet-stream',''];
  for(const type of types){
    const data={files:[new File([json],filename,{type})]};
    if(device.canShare(data))return device.share(data);
  }
  throw Error('Questo browser non condivide file .seconds.');
}

export function shortcutURL(json){
  const bytes=new TextEncoder().encode(json);
  // Conservative limit for custom URL navigation, never truncate a timer.
  if(bytes.length>96000)throw Error('Timer troppo grande per il link. Usa la condivisione del file .seconds.');
  let binary='';
  for(const byte of bytes)binary+=String.fromCharCode(byte);
  return 'shortcuts://run-shortcut?name=WOD%20to%20Seconds&input=text&text='+encodeURIComponent(btoa(binary));
}
