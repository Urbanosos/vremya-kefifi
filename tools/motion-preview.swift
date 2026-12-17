import Foundation
import ImageIO
let dest = URL(fileURLWithPath:"model/motion.gif")
let gif = CGImageDestinationCreateWithURL(dest as CFURL, "com.compuserve.gif" as CFString, 75, nil)!
CGImageDestinationSetProperties(gif, [kCGImagePropertyGIFDictionary:[kCGImagePropertyGIFLoopCount:0]] as CFDictionary)
for i in 0..<75 {
    let url = URL(fileURLWithPath:"tools/out/motion/\(i).png")
    let source = CGImageSourceCreateWithURL(url as CFURL,nil)!
    let frame = CGImageSourceCreateImageAtIndex(source,0,nil)!
    let duration = (round(Double(i+1)*100/18)-round(Double(i)*100/18))/100
    CGImageDestinationAddImage(gif,frame,[kCGImagePropertyGIFDictionary:[kCGImagePropertyGIFDelayTime:duration]] as CFDictionary)
}
precondition(CGImageDestinationFinalize(gif))
let check = CGImageSourceCreateWithURL(dest as CFURL,nil)!
precondition(CGImageSourceGetCount(check)==75)
